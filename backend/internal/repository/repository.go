package repository

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/realtime"
	"github.com/shopspring/decimal"
)

type Repository struct {
	pool *pgxpool.Pool
	hub  *realtime.Hub
}

func New(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

func (r *Repository) SetHub(h *realtime.Hub) {
	r.hub = h
}

func (r *Repository) emitTransaction(branchID, action string) {
	if r.hub != nil {
		r.hub.PublishTransaction(branchID, action)
	}
}

func (r *Repository) emitNotifications(userIDs ...string) {
	if r.hub != nil {
		r.hub.PublishNotifications(userIDs...)
	}
}

func (r *Repository) ListBalanceSources(ctx context.Context, branchID string) ([]model.BalanceSource, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id::text, name, kind::text, COALESCE(provider, '')
		FROM balance_sources
		WHERE branch_id = $1::uuid
		ORDER BY name
	`, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []model.BalanceSource
	for rows.Next() {
		var b model.BalanceSource
		if err := rows.Scan(&b.ID, &b.Name, &b.Kind, &b.Provider); err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}

func (r *Repository) ListTransactions(ctx context.Context, branchID string, limit int) ([]model.Transaction, error) {
	if limit <= 0 || limit > 100 {
		limit = 50
	}
	rows, err := r.pool.Query(ctx, `
		SELECT t.id::text, t.txn_seq, t.balance_source_id::text, bs.name,
			t.direction::text, t.product_type, t.amount, t.fee,
			COALESCE(t.external_ref, ''), COALESCE(t.note, ''), t.created_at
		FROM transactions t
		JOIN balance_sources bs ON bs.id = t.balance_source_id AND bs.branch_id = t.branch_id
		WHERE t.branch_id = $1::uuid AND t.status = 'active'
		ORDER BY t.created_at DESC
		LIMIT $2
	`, branchID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []model.Transaction
	for rows.Next() {
		var t model.Transaction
		if err := rows.Scan(
			&t.ID, &t.TransactionNumber, &t.BalanceSourceID, &t.BalanceSource,
			&t.Direction, &t.ProductType, &t.Amount, &t.Fee,
			&t.ExternalRef, &t.Note, &t.CreatedAt,
		); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (r *Repository) CreateTransaction(ctx context.Context, in model.CreateTransactionInput) (model.Transaction, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Transaction{}, err
	}
	defer tx.Rollback(ctx)

	txID, err := r.insertTransactionTxReturningID(ctx, tx, in, nil)
	if err != nil {
		return model.Transaction{}, err
	}

	var t model.Transaction
	var sourceName string
	err = tx.QueryRow(ctx, `
		SELECT id::text, txn_seq, balance_source_id::text, direction::text, product_type,
			amount, fee, COALESCE(external_ref, ''), COALESCE(note, ''), created_at
		FROM transactions WHERE id = $1::uuid
	`, txID).Scan(
		&t.ID, &t.TransactionNumber, &t.BalanceSourceID, &t.Direction, &t.ProductType,
		&t.Amount, &t.Fee, &t.ExternalRef, &t.Note, &t.CreatedAt,
	)
	if err != nil {
		return model.Transaction{}, err
	}
	_ = tx.QueryRow(ctx, `
		SELECT name FROM balance_sources WHERE id = $1 AND branch_id = $2::uuid
	`, in.BalanceSourceID, in.BranchID).Scan(&sourceName)
	t.BalanceSource = sourceName

	if err := tx.Commit(ctx); err != nil {
		return model.Transaction{}, err
	}
	r.emitTransaction(in.BranchID, "created")
	return t, nil
}

const balanceDeltaSQL = `
	COALESCE(SUM(
		CASE
			WHEN t.direction = 'in' THEN t.amount + t.fee
			WHEN t.direction = 'out' THEN -(t.amount + t.fee)
			ELSE 0
		END
	), 0)
`

const balanceDeltaJoin = `t.balance_source_id = bs.id AND t.branch_id = bs.branch_id AND t.status = 'active' AND t.product_type <> 'koreksi_batal'`

func (r *Repository) BalanceSummaries(ctx context.Context, branchID string) ([]model.BalanceSummary, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT bs.id::text, bs.name, COALESCE(bs.provider, ''), bs.kind::text,
			bs.opening_balance + `+balanceDeltaSQL+` AS balance
		FROM balance_sources bs
		LEFT JOIN transactions t ON `+balanceDeltaJoin+`
		WHERE bs.branch_id = $1::uuid
		GROUP BY bs.id, bs.name, bs.provider, bs.kind, bs.opening_balance
		ORDER BY bs.name
	`, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []model.BalanceSummary
	for rows.Next() {
		var s model.BalanceSummary
		if err := rows.Scan(&s.BalanceSourceID, &s.BalanceSourceName, &s.Provider, &s.Kind, &s.Balance); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func (r *Repository) DailyReport(ctx context.Context, branchID string, day time.Time) (model.DailyReport, error) {
	start := time.Date(day.Year(), day.Month(), day.Day(), 0, 0, 0, 0, day.Location())
	end := start.Add(24 * time.Hour)

	var report model.DailyReport
	report.Date = start.Format("2006-01-02")

	err := r.pool.QueryRow(ctx, `
		SELECT
			COALESCE(SUM(CASE WHEN direction = 'in' AND product_type NOT IN ('penyesuaian_saldo', 'saldo_awal') THEN amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN direction = 'out' AND product_type NOT IN ('penyesuaian_saldo', 'saldo_awal') THEN amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN product_type NOT IN ('penyesuaian_saldo', 'saldo_awal') THEN fee ELSE 0 END), 0),
			COUNT(*) FILTER (WHERE product_type NOT IN ('penyesuaian_saldo', 'saldo_awal')),
			COUNT(*) FILTER (WHERE product_type IN ('penyesuaian_saldo', 'saldo_awal'))
		FROM transactions
		WHERE branch_id = $1::uuid AND status = 'active'
			AND created_at >= $2 AND created_at < $3
	`, branchID, start, end).Scan(&report.TotalIn, &report.TotalOut, &report.TotalFee, &report.TransactionCount, &report.AdjustmentCount)
	if err != nil {
		return report, fmt.Errorf("laporan harian: %w", err)
	}
	return report, nil
}

func (r *Repository) BalanceSourceExists(ctx context.Context, branchID, id string) (bool, error) {
	var n int
	err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM balance_sources WHERE id = $1 AND branch_id = $2::uuid
	`, id, branchID).Scan(&n)
	return n > 0, err
}

func (r *Repository) ListBalanceSourcesAdmin(ctx context.Context, branchID string) ([]model.BalanceSourceAdmin, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT bs.id::text, bs.name, bs.kind::text, COALESCE(bs.provider, ''),
			bs.opening_balance,
			bs.opening_balance + `+balanceDeltaSQL+` AS current_balance
		FROM balance_sources bs
		LEFT JOIN transactions t ON `+balanceDeltaJoin+`
		WHERE bs.branch_id = $1::uuid
		GROUP BY bs.id, bs.name, bs.kind, bs.provider, bs.opening_balance
		ORDER BY bs.name
	`, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.BalanceSourceAdmin
	for rows.Next() {
		var b model.BalanceSourceAdmin
		if err := rows.Scan(&b.ID, &b.Name, &b.Kind, &b.Provider, &b.OpeningBalance, &b.CurrentBalance); err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}

func (r *Repository) SetOpeningBalance(ctx context.Context, branchID, id string, amount decimal.Decimal) error {
	tag, err := r.pool.Exec(ctx, `
		UPDATE balance_sources
		SET opening_balance = $3, opening_balance_updated_at = now()
		WHERE id = $1 AND branch_id = $2::uuid
	`, id, branchID, amount)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *Repository) CurrentBalance(ctx context.Context, branchID, sourceID string) (decimal.Decimal, error) {
	var bal decimal.Decimal
	err := r.pool.QueryRow(ctx, `
		SELECT bs.opening_balance + `+balanceDeltaSQL+`
		FROM balance_sources bs
		LEFT JOIN transactions t ON `+balanceDeltaJoin+`
		WHERE bs.id = $1 AND bs.branch_id = $2::uuid
		GROUP BY bs.id, bs.opening_balance
	`, sourceID, branchID).Scan(&bal)
	if errors.Is(err, pgx.ErrNoRows) {
		return bal, ErrNotFound
	}
	return bal, err
}

func (r *Repository) ListTransactionsPaginated(
	ctx context.Context,
	branchID string,
	from, to *time.Time,
	page, limit int,
) (model.PaginatedTransactions, error) {
	if limit <= 0 {
		limit = 20
	}
	if limit > 200 {
		limit = 200
	}
	if page < 1 {
		page = 1
	}

	out := model.PaginatedTransactions{
		Transactions: []model.Transaction{},
		Page:         page,
		Limit:        limit,
	}

	where := `t.branch_id = $1::uuid`
	args := []any{branchID}
	if from != nil {
		args = append(args, *from)
		where += fmt.Sprintf(` AND t.created_at >= $%d`, len(args))
	}
	if to != nil {
		args = append(args, *to)
		where += fmt.Sprintf(` AND t.created_at < $%d`, len(args))
	}

	if err := r.pool.QueryRow(ctx, `SELECT COUNT(*) FROM transactions t WHERE `+where, args...).Scan(&out.Total); err != nil {
		return out, err
	}

	out.TotalPages = (out.Total + limit - 1) / limit
	if out.TotalPages < 1 {
		out.TotalPages = 1
	}
	if page > out.TotalPages {
		page = out.TotalPages
		out.Page = page
	}

	offset := (page - 1) * limit
	queryArgs := append(append([]any{}, args...), limit, offset)
	limitParam := len(args) + 1
	offsetParam := len(args) + 2

	rows, err := r.pool.Query(ctx, fmt.Sprintf(`
		SELECT t.id::text, t.txn_seq, t.balance_source_id::text, bs.name,
			t.direction::text, t.product_type, t.amount, t.fee,
			COALESCE(t.external_ref, ''), COALESCE(t.note, ''), t.created_at,
			t.status::text, COALESCE(t.sale_group_id::text, ''), t.voided_at,
			COALESCE(t.void_reason, '')
		FROM transactions t
		JOIN balance_sources bs ON bs.id = t.balance_source_id AND bs.branch_id = t.branch_id
		WHERE %s
		ORDER BY t.created_at DESC, t.txn_seq DESC
		LIMIT $%d OFFSET $%d
	`, where, limitParam, offsetParam), queryArgs...)
	if err != nil {
		return out, err
	}
	defer rows.Close()

	for rows.Next() {
		var t model.Transaction
		if err := rows.Scan(
			&t.ID, &t.TransactionNumber, &t.BalanceSourceID, &t.BalanceSource,
			&t.Direction, &t.ProductType, &t.Amount, &t.Fee,
			&t.ExternalRef, &t.Note, &t.CreatedAt,
			&t.Status, &t.SaleGroupID, &t.VoidedAt,
			&t.VoidReason,
		); err != nil {
			return out, err
		}
		out.Transactions = append(out.Transactions, t)
	}
	return out, rows.Err()
}

func (r *Repository) ListTransactionsInRange(ctx context.Context, branchID string, from, to time.Time, limit int, includeVoided bool) ([]model.Transaction, error) {
	if limit <= 0 || limit > 500 {
		limit = 500
	}
	statusFilter := `AND t.status = 'active'`
	if includeVoided {
		statusFilter = ""
	}
	rows, err := r.pool.Query(ctx, `
		SELECT t.id::text, t.txn_seq, t.balance_source_id::text, bs.name,
			t.direction::text, t.product_type, t.amount, t.fee,
			COALESCE(t.external_ref, ''), COALESCE(t.note, ''), t.created_at,
			t.status::text, COALESCE(t.sale_group_id::text, ''), t.voided_at
		FROM transactions t
		JOIN balance_sources bs ON bs.id = t.balance_source_id AND bs.branch_id = t.branch_id
		WHERE t.branch_id = $1::uuid AND t.created_at >= $2 AND t.created_at < $3 `+statusFilter+`
		ORDER BY t.created_at DESC
		LIMIT $4
	`, branchID, from, to, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.Transaction
	for rows.Next() {
		var t model.Transaction
		if err := rows.Scan(
			&t.ID, &t.TransactionNumber, &t.BalanceSourceID, &t.BalanceSource,
			&t.Direction, &t.ProductType, &t.Amount, &t.Fee,
			&t.ExternalRef, &t.Note, &t.CreatedAt,
			&t.Status, &t.SaleGroupID, &t.VoidedAt,
		); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (r *Repository) ReportSummaryRange(ctx context.Context, branchID string, from, to time.Time) ([]model.ReportSummaryDay, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT
			(to_char(d.day, 'YYYY-MM-DD')) AS day,
			COALESCE(SUM(CASE WHEN t.direction = 'in' AND t.product_type NOT IN ('penyesuaian_saldo', 'saldo_awal') THEN t.amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN t.direction = 'out' AND t.product_type NOT IN ('penyesuaian_saldo', 'saldo_awal') THEN t.amount ELSE 0 END), 0),
			COALESCE(SUM(CASE WHEN t.product_type NOT IN ('penyesuaian_saldo', 'saldo_awal') THEN t.fee ELSE 0 END), 0),
			COUNT(t.id) FILTER (WHERE t.product_type NOT IN ('penyesuaian_saldo', 'saldo_awal'))
		FROM generate_series($1::date, ($2::date - interval '1 day'), interval '1 day') AS d(day)
		LEFT JOIN transactions t ON t.created_at >= d.day AND t.created_at < d.day + interval '1 day'
			AND t.branch_id = $3::uuid AND t.status = 'active'
		GROUP BY d.day
		ORDER BY d.day
	`, from, to, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.ReportSummaryDay
	for rows.Next() {
		var s model.ReportSummaryDay
		if err := rows.Scan(&s.Date, &s.TotalIn, &s.TotalOut, &s.TotalFee, &s.TransactionCount); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}