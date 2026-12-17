package service

import (
	"context"
	"fmt"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

// MatchFeeRecommendation returns the recommended fee when amount is within an inclusive range.
func MatchFeeRecommendation(rules []model.FeeRecommendation, productType string, amount decimal.Decimal) *decimal.Decimal {
	if amount.IsNegative() {
		return nil
	}
	var best *model.FeeRecommendation
	for i := range rules {
		r := &rules[i]
		if r.ProductType != productType {
			continue
		}
		if amount.LessThan(r.AmountMin) || amount.GreaterThan(r.AmountMax) {
			continue
		}
		if best == nil {
			best = r
			continue
		}
		span := r.AmountMax.Sub(r.AmountMin)
		bestSpan := best.AmountMax.Sub(best.AmountMin)
		if span.LessThan(bestSpan) {
			best = r
		}
	}
	if best == nil {
		return nil
	}
	f := best.RecommendedFee
	return &f
}

type FeeRecommendationInput struct {
	ProductType    string
	AmountMin      decimal.Decimal
	AmountMax      decimal.Decimal
	RecommendedFee decimal.Decimal
}

func validateFeeRecommendationInput(in FeeRecommendationInput) error {
	if !model.IsKnownProductType(in.ProductType) {
		return fmt.Errorf("jenis transaksi tidak dikenal")
	}
	if in.AmountMin.IsNegative() || in.AmountMax.IsNegative() || in.RecommendedFee.IsNegative() {
		return fmt.Errorf("nominal dan komisi tidak boleh negatif")
	}
	if in.AmountMax.LessThan(in.AmountMin) {
		return fmt.Errorf("nominal maksimal harus lebih besar atau sama dengan minimal")
	}
	return nil
}

func (s *Service) ListFeeRecommendations(ctx context.Context) ([]model.FeeRecommendation, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListFeeRecommendations(ctx, orgID)
}

func (s *AdminService) ListFeeRecommendations(ctx context.Context) ([]model.FeeRecommendation, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.bookRepo.ListFeeRecommendations(ctx, orgID)
}

func (s *AdminService) CreateFeeRecommendation(ctx context.Context, in FeeRecommendationInput) (model.FeeRecommendation, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return model.FeeRecommendation{}, err
	}
	if err := validateFeeRecommendationInput(in); err != nil {
		return model.FeeRecommendation{}, err
	}
	overlap, err := s.bookRepo.FeeRecommendationOverlaps(ctx, orgID, in.ProductType, in.AmountMin, in.AmountMax, "")
	if err != nil {
		return model.FeeRecommendation{}, err
	}
	if overlap {
		return model.FeeRecommendation{}, fmt.Errorf("rentang nominal tumpang tindih dengan aturan lain untuk jenis ini")
	}
	return s.bookRepo.CreateFeeRecommendation(ctx, orgID, model.FeeRecommendation{
		ProductType:    in.ProductType,
		AmountMin:      in.AmountMin,
		AmountMax:      in.AmountMax,
		RecommendedFee: in.RecommendedFee,
	})
}

func (s *AdminService) UpdateFeeRecommendation(ctx context.Context, id string, in FeeRecommendationInput) (model.FeeRecommendation, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return model.FeeRecommendation{}, err
	}
	if err := validateFeeRecommendationInput(in); err != nil {
		return model.FeeRecommendation{}, err
	}
	overlap, err := s.bookRepo.FeeRecommendationOverlaps(ctx, orgID, in.ProductType, in.AmountMin, in.AmountMax, id)
	if err != nil {
		return model.FeeRecommendation{}, err
	}
	if overlap {
		return model.FeeRecommendation{}, fmt.Errorf("rentang nominal tumpang tindih dengan aturan lain untuk jenis ini")
	}
	fr, err := s.bookRepo.UpdateFeeRecommendation(ctx, id, model.FeeRecommendation{
		ProductType:    in.ProductType,
		AmountMin:      in.AmountMin,
		AmountMax:      in.AmountMax,
		RecommendedFee: in.RecommendedFee,
	})
	if err == repository.ErrNotFound {
		return model.FeeRecommendation{}, fmt.Errorf("aturan tidak ditemukan")
	}
	return fr, err
}

func (s *AdminService) DeleteFeeRecommendation(ctx context.Context, id string) error {
	err := s.bookRepo.DeleteFeeRecommendation(ctx, id)
	if err == repository.ErrNotFound {
		return fmt.Errorf("aturan tidak ditemukan")
	}
	return err
}