package service

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func TestMatchFeeRecommendation(t *testing.T) {
	rules := []model.FeeRecommendation{
		{ProductType: "pulsa", AmountMin: decimal.NewFromInt(1000), AmountMax: decimal.NewFromInt(50000), RecommendedFee: decimal.NewFromInt(2000)},
		{ProductType: "pulsa", AmountMin: decimal.NewFromInt(50001), AmountMax: decimal.NewFromInt(100000), RecommendedFee: decimal.NewFromInt(3000)},
	}
	got := MatchFeeRecommendation(rules, "pulsa", decimal.NewFromInt(25000))
	if got == nil || !got.Equal(decimal.NewFromInt(2000)) {
		t.Fatalf("expected 2000, got %v", got)
	}
	got = MatchFeeRecommendation(rules, "pulsa", decimal.NewFromInt(99))
	if got != nil {
		t.Fatal("expected nil below range")
	}
}

func TestValidateFeeRecommendationInput(t *testing.T) {
	err := validateFeeRecommendationInput(FeeRecommendationInput{
		ProductType: "pulsa",
		AmountMin:   decimal.NewFromInt(100),
		AmountMax:   decimal.NewFromInt(50),
		RecommendedFee: decimal.NewFromInt(1000),
	})
	if err == nil {
		t.Fatal("expected error when min > max")
	}
	err = validateFeeRecommendationInput(FeeRecommendationInput{
		ProductType: "unknown",
		AmountMin:   decimal.NewFromInt(1),
		AmountMax:   decimal.NewFromInt(10),
		RecommendedFee: decimal.NewFromInt(1),
	})
	if err == nil {
		t.Fatal("expected error for unknown product type")
	}
}