package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func (r *Repository) ListConsignmentStock(ctx context.Context, branchID string, includeZero bool) ([]model.ConsignmentStock, error) {
	q := `
		SELECT id::text, branch_id::text, supplier_name, product_name, qty,
			COALESCE(note, ''), created_at, updated_at
		FROM consignment_stock
		WHERE branch_id = $1::uuid`
	if !includeZero {
		q += ` AND qty > 0`
	}
	q += ` ORDER BY supplier_name, product_name`
	rows, err := r.pool.Query(ctx, q, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.ConsignmentStock
	for rows.Next() {
		var s model.ConsignmentStock
		if err := rows.Scan(&s.ID, &s.BranchID, &s.SupplierName, &s.ProductName, &s.Qty,
			&s.Note, &s.CreatedAt, &s.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func (r *Repository) ReceiveConsignmentStock(ctx context.Context, branchID, supplierName, productName, note string, qty int) (model.ConsignmentStock, error) {
	var s model.ConsignmentStock
	err := r.pool.QueryRow(ctx, `
		INSERT INTO consignment_stock (branch_id, supplier_name, product_name, qty, note)
		VALUES ($1::uuid, $2, $3, $4, $5)
		ON CONFLICT (branch_id, supplier_name, product_name)
		DO UPDATE SET qty = consignment_stock.qty + EXCLUDED.qty,
			note = CASE WHEN EXCLUDED.note <> '' THEN EXCLUDED.note ELSE consignment_stock.note END,
			updated_at = now()
		RETURNING id::text, branch_id::text, supplier_name, product_name, qty,
			COALESCE(note, ''), created_at, updated_at
	`, branchID, supplierName, productName, qty, note).Scan(
		&s.ID, &s.BranchID, &s.SupplierName, &s.ProductName, &s.Qty,
		&s.Note, &s.CreatedAt, &s.UpdatedAt,
	)
	return s, err
}

func (r *Repository) GetConsignmentStock(ctx context.Context, branchID, id string) (model.ConsignmentStock, error) {
	var s model.ConsignmentStock
	err := r.pool.QueryRow(ctx, `
		SELECT id::text, branch_id::text, supplier_name, product_name, qty,
			COALESCE(note, ''), created_at, updated_at
		FROM consignment_stock WHERE id = $1 AND branch_id = $2::uuid
	`, id, branchID).Scan(
		&s.ID, &s.BranchID, &s.SupplierName, &s.ProductName, &s.Qty,
		&s.Note, &s.CreatedAt, &s.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return s, ErrNotFound
	}
	return s, err
}

func (r *Repository) PatchConsignmentStock(ctx context.Context, branchID, id string, qty int, note string) (model.ConsignmentStock, error) {
	var s model.ConsignmentStock
	err := r.pool.QueryRow(ctx, `
		UPDATE consignment_stock
		SET qty = $3, note = COALESCE(NULLIF($4, ''), note), updated_at = now()
		WHERE id = $1 AND branch_id = $2::uuid
		RETURNING id::text, branch_id::text, supplier_name, product_name, qty,
			COALESCE(note, ''), created_at, updated_at
	`, id, branchID, qty, note).Scan(
		&s.ID, &s.BranchID, &s.SupplierName, &s.ProductName, &s.Qty,
		&s.Note, &s.CreatedAt, &s.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return s, ErrNotFound
	}
	return s, err
}

func (r *Repository) DecrementConsignmentStockTx(ctx context.Context, tx pgx.Tx, branchID, stockID string) (model.ConsignmentStock, error) {
	var s model.ConsignmentStock
	err := tx.QueryRow(ctx, `
		UPDATE consignment_stock
		SET qty = qty - 1, updated_at = now()
		WHERE id = $1 AND branch_id = $2::uuid AND qty >= 1
		RETURNING id::text, branch_id::text, supplier_name, product_name, qty,
			COALESCE(note, ''), created_at, updated_at
	`, stockID, branchID).Scan(
		&s.ID, &s.BranchID, &s.SupplierName, &s.ProductName, &s.Qty,
		&s.Note, &s.CreatedAt, &s.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return s, ErrNotFound
	}
	return s, err
}