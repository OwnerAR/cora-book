package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (r *Repository) balanceSourceOnBranch(ctx context.Context, branchID, sourceID string) (bool, error) {
	return r.BalanceSourceExists(ctx, branchID, sourceID)
}

func (r *Repository) branchName(ctx context.Context, branchID string) (string, error) {
	var name string
	err := r.pool.QueryRow(ctx, `SELECT name FROM branches WHERE id = $1::uuid`, branchID).Scan(&name)
	return name, err
}

func (r *Repository) DisburseBranchLoan(ctx context.Context, in model.BranchLoanDisburseInput) (model.BranchLoan, error) {
	if in.FromBranchID == in.ToBranchID {
		return model.BranchLoan{}, fmt.Errorf("cabang asal dan tujuan tidak boleh sama")
	}
	if in.Amount.LessThanOrEqual(decimal.Zero) {
		return model.BranchLoan{}, fmt.Errorf("nominal harus lebih dari nol")
	}
	okFrom, err := r.balanceSourceOnBranch(ctx, in.FromBranchID, in.FromBalanceSourceID)
	if err != nil || !okFrom {
		return model.BranchLoan{}, fmt.Errorf("akun sumber tidak sesuai cabang peminjam")
	}
	okTo, err := r.balanceSourceOnBranch(ctx, in.ToBranchID, in.ToBalanceSourceID)
	if err != nil || !okTo {
		return model.BranchLoan{}, fmt.Errorf("akun tujuan tidak sesuai cabang penerima")
	}

	toName, err := r.branchName(ctx, in.ToBranchID)
	if err != nil {
		return model.BranchLoan{}, fmt.Errorf("cabang penerima tidak ditemukan")
	}

	loanGroupID := uuid.New().String()
	noteOut := fmt.Sprintf("Pinjaman ke %s", toName)
	if strings.TrimSpace(in.Note) != "" {
		noteOut = strings.TrimSpace(in.Note)
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.BranchLoan{}, err
	}
	defer tx.Rollback(ctx)

	gid := loanGroupID
	lenderOutID, err := r.insertTransactionTxReturningID(ctx, tx, model.CreateTransactionInput{
		BranchID:        in.FromBranchID,
		BalanceSourceID: in.FromBalanceSourceID,
		Direction:       "out",
		ProductType:     model.ProductTypePinjamanAntarCabang,
		Amount:          in.Amount,
		Fee:             decimal.Zero,
		ExternalRef:     in.ExternalRef,
		Note:            noteOut,
		SourceMenu:      model.SourceMenuPinjamSaldo,
	}, &gid)
	if err != nil {
		return model.BranchLoan{}, err
	}

	fromName, _ := r.branchName(ctx, in.FromBranchID)
	noteIn := fmt.Sprintf("Pinjaman dari %s", fromName)
	if strings.TrimSpace(in.Note) != "" {
		noteIn = strings.TrimSpace(in.Note)
	}

	borrowerInID, err := r.insertTransactionTxReturningID(ctx, tx, model.CreateTransactionInput{
		BranchID:        in.ToBranchID,
		BalanceSourceID: in.ToBalanceSourceID,
		Direction:       "in",
		ProductType:     model.ProductTypePinjamanAntarCabang,
		Amount:          in.Amount,
		Fee:             decimal.Zero,
		ExternalRef:     in.ExternalRef,
		Note:            noteIn,
		SourceMenu:      model.SourceMenuPinjamSaldo,
	}, &gid)
	if err != nil {
		return model.BranchLoan{}, err
	}

	var loanID string
	var createdAt time.Time
	err = tx.QueryRow(ctx, `
		INSERT INTO branch_loans (
			from_branch_id, to_branch_id, from_balance_source_id, to_balance_source_id,
			amount, external_ref, note, loan_group_id,
			lender_out_transaction_id, borrower_in_transaction_id, created_by_user_id
		) VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8::uuid, $9, $10, NULLIF($11, '')::uuid)
		RETURNING id::text, created_at
	`, in.FromBranchID, in.ToBranchID, in.FromBalanceSourceID, in.ToBalanceSourceID,
		in.Amount, in.ExternalRef, strings.TrimSpace(in.Note), loanGroupID,
		lenderOutID, borrowerInID, in.CreatedByUserID).Scan(&loanID, &createdAt)
	if err != nil {
		return model.BranchLoan{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.BranchLoan{}, err
	}
	r.emitTransaction(in.FromBranchID, "created")
	r.emitTransaction(in.ToBranchID, "created")
	return r.GetBranchLoan(ctx, loanID)
}

func (r *Repository) GetBranchLoan(ctx context.Context, id string) (model.BranchLoan, error) {
	return r.scanBranchLoan(r.pool.QueryRow(ctx, branchLoanSelect+` WHERE bl.id = $1::uuid`, id))
}

const branchLoanSelect = `
	SELECT bl.id::text,
		bl.from_branch_id::text, bf.name,
		bl.to_branch_id::text, bt.name,
		bl.from_balance_source_id::text, bsf.name,
		bl.to_balance_source_id::text, bst.name,
		bl.amount, bl.external_ref, bl.note, bl.status::text,
		bl.created_at, bl.settled_at
	FROM branch_loans bl
	JOIN branches bf ON bf.id = bl.from_branch_id
	JOIN branches bt ON bt.id = bl.to_branch_id
	JOIN balance_sources bsf ON bsf.id = bl.from_balance_source_id AND bsf.branch_id = bl.from_branch_id
	JOIN balance_sources bst ON bst.id = bl.to_balance_source_id AND bst.branch_id = bl.to_branch_id
`

func (r *Repository) scanBranchLoan(row pgx.Row) (model.BranchLoan, error) {
	var bl model.BranchLoan
	var settledAt *time.Time
	err := row.Scan(
		&bl.ID,
		&bl.FromBranchID, &bl.FromBranchName,
		&bl.ToBranchID, &bl.ToBranchName,
		&bl.FromBalanceSourceID, &bl.FromBalanceSourceName,
		&bl.ToBalanceSourceID, &bl.ToBalanceSourceName,
		&bl.Amount, &bl.ExternalRef, &bl.Note, &bl.Status,
		&bl.CreatedAt, &settledAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return bl, ErrNotFound
	}
	bl.SettledAt = settledAt
	return bl, err
}

func (r *Repository) ListBranchLoans(ctx context.Context, status, branchID string) ([]model.BranchLoan, error) {
	q := branchLoanSelect + `
		WHERE ($1 = '' OR bl.status::text = $1)
		AND ($2 = '' OR bl.from_branch_id = $2::uuid OR bl.to_branch_id = $2::uuid)
		ORDER BY bl.created_at DESC
	`
	rows, err := r.pool.Query(ctx, q, status, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.BranchLoan
	for rows.Next() {
		var bl model.BranchLoan
		var settledAt *time.Time
		if err := rows.Scan(
			&bl.ID,
			&bl.FromBranchID, &bl.FromBranchName,
			&bl.ToBranchID, &bl.ToBranchName,
			&bl.FromBalanceSourceID, &bl.FromBalanceSourceName,
			&bl.ToBalanceSourceID, &bl.ToBalanceSourceName,
			&bl.Amount, &bl.ExternalRef, &bl.Note, &bl.Status,
			&bl.CreatedAt, &settledAt,
		); err != nil {
			return nil, err
		}
		bl.SettledAt = settledAt
		out = append(out, bl)
	}
	return out, rows.Err()
}

func (r *Repository) SettleBranchLoan(ctx context.Context, loanID, borrowerBalanceSourceID, externalRef, note string) (model.BranchLoan, error) {
	loan, err := r.GetBranchLoan(ctx, loanID)
	if err != nil {
		return model.BranchLoan{}, fmt.Errorf("piutang tidak ditemukan")
	}
	if loan.Status != "open" {
		return model.BranchLoan{}, fmt.Errorf("piutang sudah dilunasi")
	}

	borrowerSource := borrowerBalanceSourceID
	if borrowerSource == "" {
		borrowerSource = loan.ToBalanceSourceID
	}
	ok, err := r.balanceSourceOnBranch(ctx, loan.ToBranchID, borrowerSource)
	if err != nil || !ok {
		return model.BranchLoan{}, fmt.Errorf("akun sumber pelunasan tidak sesuai cabang penerima")
	}

	settleGroupID := uuid.New().String()
	noteOut := fmt.Sprintf("Pelunasan pinjaman ke %s", loan.FromBranchName)
	if strings.TrimSpace(note) != "" {
		noteOut = strings.TrimSpace(note)
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.BranchLoan{}, err
	}
	defer tx.Rollback(ctx)

	gid := settleGroupID
	borrowerOutID, err := r.insertTransactionTxReturningID(ctx, tx, model.CreateTransactionInput{
		BranchID:        loan.ToBranchID,
		BalanceSourceID: borrowerSource,
		Direction:       "out",
		ProductType:     model.ProductTypePinjamanAntarCabang,
		Amount:          loan.Amount,
		Fee:             decimal.Zero,
		ExternalRef:     externalRef,
		Note:            noteOut,
		SourceMenu:      model.SourceMenuPinjamSaldo,
	}, &gid)
	if err != nil {
		return model.BranchLoan{}, err
	}

	noteIn := fmt.Sprintf("Pelunasan pinjaman dari %s", loan.ToBranchName)
	if strings.TrimSpace(note) != "" {
		noteIn = strings.TrimSpace(note)
	}

	lenderInID, err := r.insertTransactionTxReturningID(ctx, tx, model.CreateTransactionInput{
		BranchID:        loan.FromBranchID,
		BalanceSourceID: loan.FromBalanceSourceID,
		Direction:       "in",
		ProductType:     model.ProductTypePinjamanAntarCabang,
		Amount:          loan.Amount,
		Fee:             decimal.Zero,
		ExternalRef:     externalRef,
		Note:            noteIn,
		SourceMenu:      model.SourceMenuPinjamSaldo,
	}, &gid)
	if err != nil {
		return model.BranchLoan{}, err
	}

	tag, err := tx.Exec(ctx, `
		UPDATE branch_loans
		SET status = 'settled',
			settlement_group_id = $2::uuid,
			settlement_borrower_out_transaction_id = $3,
			settlement_lender_in_transaction_id = $4,
			settled_at = now()
		WHERE id = $1::uuid AND status = 'open'
	`, loanID, settleGroupID, borrowerOutID, lenderInID)
	if err != nil {
		return model.BranchLoan{}, err
	}
	if tag.RowsAffected() == 0 {
		return model.BranchLoan{}, ErrNotFound
	}

	if err := tx.Commit(ctx); err != nil {
		return model.BranchLoan{}, err
	}
	r.emitTransaction(loan.FromBranchID, "created")
	r.emitTransaction(loan.ToBranchID, "created")
	return r.GetBranchLoan(ctx, loanID)
}