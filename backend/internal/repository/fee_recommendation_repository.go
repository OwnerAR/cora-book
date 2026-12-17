package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (r *Repository) ListFeeRecommendations(ctx context.Context, organizationID string) ([]model.FeeRecommendation, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id::text, product_type, amount_min, amount_max, recommended_fee
		FROM fee_recommendations
		WHERE organization_id = $1::uuid
		ORDER BY product_type, amount_min
	`, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.FeeRecommendation
	for rows.Next() {
		var fr model.FeeRecommendation
		if err := rows.Scan(&fr.ID, &fr.ProductType, &fr.AmountMin, &fr.AmountMax, &fr.RecommendedFee); err != nil {
			return nil, err
		}
		out = append(out, fr)
	}
	return out, rows.Err()
}

func (r *Repository) CreateFeeRecommendation(ctx context.Context, organizationID string, fr model.FeeRecommendation) (model.FeeRecommendation, error) {
	err := r.pool.QueryRow(ctx, `
		INSERT INTO fee_recommendations (product_type, amount_min, amount_max, recommended_fee, organization_id)
		VALUES ($1, $2, $3, $4, $5::uuid)
		RETURNING id::text, product_type, amount_min, amount_max, recommended_fee
	`, fr.ProductType, fr.AmountMin, fr.AmountMax, fr.RecommendedFee, organizationID).Scan(
		&fr.ID, &fr.ProductType, &fr.AmountMin, &fr.AmountMax, &fr.RecommendedFee,
	)
	return fr, err
}

func (r *Repository) UpdateFeeRecommendation(ctx context.Context, id string, fr model.FeeRecommendation) (model.FeeRecommendation, error) {
	err := r.pool.QueryRow(ctx, `
		UPDATE fee_recommendations
		SET product_type = $2, amount_min = $3, amount_max = $4, recommended_fee = $5
		WHERE id = $1::uuid
		RETURNING id::text, product_type, amount_min, amount_max, recommended_fee
	`, id, fr.ProductType, fr.AmountMin, fr.AmountMax, fr.RecommendedFee).Scan(
		&fr.ID, &fr.ProductType, &fr.AmountMin, &fr.AmountMax, &fr.RecommendedFee,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return fr, ErrNotFound
	}
	return fr, err
}

func (r *Repository) DeleteFeeRecommendation(ctx context.Context, id string) error {
	tag, err := r.pool.Exec(ctx, `DELETE FROM fee_recommendations WHERE id = $1::uuid`, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *Repository) FeeRecommendationOverlaps(
	ctx context.Context,
	organizationID string,
	productType string,
	minAmt, maxAmt decimal.Decimal,
	excludeID string,
) (bool, error) {
	var n int
	err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM fee_recommendations
		WHERE organization_id = $1::uuid
		  AND product_type = $2
		  AND amount_min <= $4
		  AND amount_max >= $3
		  AND ($5::uuid IS NULL OR id <> $5::uuid)
	`, organizationID, productType, minAmt, maxAmt, nullUUID(excludeID)).Scan(&n)
	return n > 0, err
}

func nullUUID(id string) *string {
	if id == "" {
		return nil
	}
	return &id
}