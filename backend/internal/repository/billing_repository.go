package repository

import (
	"context"
	"encoding/json"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func (r *AuthRepository) ListBillingPlans(ctx context.Context, activeOnly bool) ([]model.BillingPlan, error) {
	q := `
		SELECT id::text, code, name, price_idr, duration_days, max_branches, max_users, is_active, sort_order
		FROM billing_plans`
	if activeOnly {
		q += ` WHERE is_active = true`
	}
	q += ` ORDER BY sort_order, name`
	rows, err := r.pool.Query(ctx, q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.BillingPlan
	for rows.Next() {
		var p model.BillingPlan
		if err := rows.Scan(&p.ID, &p.Code, &p.Name, &p.PriceIDR, &p.DurationDays,
			&p.MaxBranches, &p.MaxUsers, &p.IsActive, &p.SortOrder); err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

func (r *AuthRepository) GetBillingPlanByCode(ctx context.Context, code string) (model.BillingPlan, error) {
	var p model.BillingPlan
	err := r.pool.QueryRow(ctx, `
		SELECT id::text, code, name, price_idr, duration_days, max_branches, max_users, is_active, sort_order
		FROM billing_plans WHERE code = $1
	`, code).Scan(&p.ID, &p.Code, &p.Name, &p.PriceIDR, &p.DurationDays,
		&p.MaxBranches, &p.MaxUsers, &p.IsActive, &p.SortOrder)
	if errors.Is(err, pgx.ErrNoRows) {
		return p, ErrNotFound
	}
	return p, err
}

func (r *AuthRepository) GetBillingPlanByID(ctx context.Context, id string) (model.BillingPlan, error) {
	var p model.BillingPlan
	err := r.pool.QueryRow(ctx, `
		SELECT id::text, code, name, price_idr, duration_days, max_branches, max_users, is_active, sort_order
		FROM billing_plans WHERE id = $1::uuid
	`, id).Scan(&p.ID, &p.Code, &p.Name, &p.PriceIDR, &p.DurationDays,
		&p.MaxBranches, &p.MaxUsers, &p.IsActive, &p.SortOrder)
	if errors.Is(err, pgx.ErrNoRows) {
		return p, ErrNotFound
	}
	return p, err
}

func (r *AuthRepository) UpsertBillingPlan(ctx context.Context, id string, in model.BillingPlanInput) (model.BillingPlan, error) {
	if id == "" {
		err := r.pool.QueryRow(ctx, `
			INSERT INTO billing_plans (code, name, price_idr, duration_days, max_branches, max_users, is_active, sort_order)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
			RETURNING id::text
		`, in.Code, in.Name, in.PriceIDR, in.DurationDays, in.MaxBranches, in.MaxUsers, in.IsActive, in.SortOrder).Scan(&id)
		if err != nil {
			return model.BillingPlan{}, err
		}
	} else {
		_, err := r.pool.Exec(ctx, `
			UPDATE billing_plans
			SET code = $2, name = $3, price_idr = $4, duration_days = $5,
			    max_branches = $6, max_users = $7, is_active = $8, sort_order = $9
			WHERE id = $1::uuid
		`, id, in.Code, in.Name, in.PriceIDR, in.DurationDays, in.MaxBranches, in.MaxUsers, in.IsActive, in.SortOrder)
		if err != nil {
			return model.BillingPlan{}, err
		}
	}
	return r.GetBillingPlanByID(ctx, id)
}

func (r *AuthRepository) CreateBillingInvoice(ctx context.Context, orgID, planID string, amount int64, orderID string) (string, error) {
	var id string
	err := r.pool.QueryRow(ctx, `
		INSERT INTO billing_invoices (organization_id, plan_id, amount_idr, midtrans_order_id, status)
		VALUES ($1::uuid, $2::uuid, $3, $4, 'pending')
		RETURNING id::text
	`, orgID, planID, amount, orderID).Scan(&id)
	return id, err
}

func (r *AuthRepository) SetInvoiceSnapToken(ctx context.Context, invoiceID, token string) error {
	_, err := r.pool.Exec(ctx, `UPDATE billing_invoices SET snap_token = $2, updated_at = now() WHERE id = $1::uuid`, invoiceID, token)
	return err
}

func (r *AuthRepository) GetInvoiceByOrderID(ctx context.Context, orderID string) (model.BillingInvoice, string, string, error) {
	var inv model.BillingInvoice
	var orgID, planID string
	err := r.pool.QueryRow(ctx, `
		SELECT i.id::text, i.organization_id::text, i.plan_id::text, i.amount_idr, i.status,
			i.midtrans_order_id, i.paid_at, i.created_at
		FROM billing_invoices i
		WHERE i.midtrans_order_id = $1
	`, orderID).Scan(&inv.ID, &orgID, &planID, &inv.AmountIDR, &inv.Status,
		&inv.MidtransOrderID, &inv.PaidAt, &inv.CreatedAt)
	inv.OrganizationID = orgID
	return inv, orgID, planID, err
}

func (r *AuthRepository) MarkInvoicePaid(ctx context.Context, orderID string, raw json.RawMessage) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var invID, orgID, planID string
	var durationDays int
	err = tx.QueryRow(ctx, `
		UPDATE billing_invoices
		SET status = 'paid', paid_at = now(), raw_notification = $2::jsonb, updated_at = now()
		WHERE midtrans_order_id = $1 AND status = 'pending'
		RETURNING id::text, organization_id::text, plan_id::text
	`, orderID, raw).Scan(&invID, &orgID, &planID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	if err := tx.QueryRow(ctx, `SELECT duration_days FROM billing_plans WHERE id = $1::uuid`, planID).Scan(&durationDays); err != nil {
		return err
	}
	var base time.Time
	if err := tx.QueryRow(ctx, `SELECT COALESCE(plan_expires_at, now()) FROM organizations WHERE id = $1::uuid`, orgID).Scan(&base); err != nil {
		return err
	}
	if base.Before(time.Now()) {
		base = time.Now()
	}
	newExp := base.AddDate(0, 0, durationDays)
	_, err = tx.Exec(ctx, `
		UPDATE organizations
		SET plan_id = $2::uuid, plan_expires_at = $3, billing_status = 'active'
		WHERE id = $1::uuid
	`, orgID, planID, newExp)
	if err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *AuthRepository) ListInvoicesByOrg(ctx context.Context, orgID string) ([]model.BillingInvoice, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT i.id::text, p.code, i.amount_idr, i.status, i.midtrans_order_id, i.paid_at, i.created_at
		FROM billing_invoices i
		JOIN billing_plans p ON p.id = i.plan_id
		WHERE i.organization_id = $1::uuid
		ORDER BY i.created_at DESC
		LIMIT 50
	`, orgID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.BillingInvoice
	for rows.Next() {
		var inv model.BillingInvoice
		if err := rows.Scan(&inv.ID, &inv.PlanCode, &inv.AmountIDR, &inv.Status,
			&inv.MidtransOrderID, &inv.PaidAt, &inv.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, inv)
	}
	return out, rows.Err()
}

func (r *AuthRepository) ListAllInvoices(ctx context.Context) ([]model.BillingInvoice, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT i.id::text, o.name, p.code, i.amount_idr, i.status, i.midtrans_order_id, i.paid_at, i.created_at
		FROM billing_invoices i
		JOIN organizations o ON o.id = i.organization_id
		JOIN billing_plans p ON p.id = i.plan_id
		ORDER BY i.created_at DESC
		LIMIT 200
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.BillingInvoice
	for rows.Next() {
		var inv model.BillingInvoice
		if err := rows.Scan(&inv.ID, &inv.OrganizationName, &inv.PlanCode, &inv.AmountIDR, &inv.Status,
			&inv.MidtransOrderID, &inv.PaidAt, &inv.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, inv)
	}
	return out, rows.Err()
}

func (r *AuthRepository) AssignOrgFreePlan(ctx context.Context, orgID string) error {
	_, err := r.pool.Exec(ctx, `
		UPDATE organizations
		SET plan_id = (SELECT id FROM billing_plans WHERE code = 'free'),
		    billing_status = 'active'
		WHERE id = $1::uuid
	`, orgID)
	return err
}