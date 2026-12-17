package model

import "testing"

func TestPublicPlansFromBilling(t *testing.T) {
	plans := []BillingPlan{
		{ID: "a", Code: "free", Name: "Gratis", PriceIDR: 0, IsActive: true, SortOrder: 0},
		{ID: "b", Code: "old", Name: "Lama", IsActive: false, SortOrder: 5},
		{ID: "c", Code: "starter", Name: "Starter", PriceIDR: 99000, DurationDays: 30, MaxBranches: 2, MaxUsers: 5, IsActive: true, SortOrder: 10},
	}
	got := PublicPlansFromBilling(plans)
	if len(got) != 2 {
		t.Fatalf("len=%d want 2", len(got))
	}
	if got[0].Code != "free" || got[1].Code != "starter" {
		t.Fatalf("codes=%q,%q", got[0].Code, got[1].Code)
	}
	if got[1].PriceIDR != 99000 || got[1].MaxUsers != 5 {
		t.Fatalf("starter fields=%+v", got[1])
	}
}