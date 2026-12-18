package service

import (
	"testing"

	"github.com/qora-book/qora-book/backend/internal/model"
)

func TestApplyOrganizationPatchDefaults_paidPlan(t *testing.T) {
	planID := "p1"
	in := model.PatchOrganizationInput{PlanID: &planID}
	plan := model.BillingPlan{Code: "starter", PriceIDR: 99000, DurationDays: 30}
	out := applyOrganizationPatchDefaults(in, &plan)
	if out.PlanExpiresAt == nil {
		t.Fatal("expected auto expires")
	}
	if out.BillingStatus == nil || *out.BillingStatus != "active" {
		t.Fatalf("billing status=%v", out.BillingStatus)
	}
}

func TestApplyOrganizationPatchDefaults_freeClears(t *testing.T) {
	planID := "p1"
	in := model.PatchOrganizationInput{PlanID: &planID}
	plan := model.BillingPlan{Code: "free", PriceIDR: 0, DurationDays: 0}
	out := applyOrganizationPatchDefaults(in, &plan)
	if out.ClearPlanExpiresAt == nil || !*out.ClearPlanExpiresAt {
		t.Fatal("expected clear expires")
	}
}