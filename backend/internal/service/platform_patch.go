package service

import (
	"time"

	"github.com/qora-book/qora-book/backend/internal/model"
)

func applyOrganizationPatchDefaults(in model.PatchOrganizationInput, plan *model.BillingPlan) model.PatchOrganizationInput {
	out := in
	if in.PlanID == nil || plan == nil {
		return out
	}
	if in.BillingStatus == nil {
		active := "active"
		out.BillingStatus = &active
	}
	if in.PlanExpiresAt != nil {
		return out
	}
	if clear := planExpiresShouldClear(plan); clear {
		t := true
		out.ClearPlanExpiresAt = &t
		return out
	}
	if plan.DurationDays > 0 {
		exp := time.Now().UTC().AddDate(0, 0, plan.DurationDays)
		out.PlanExpiresAt = &exp
	}
	return out
}

func planExpiresShouldClear(plan *model.BillingPlan) bool {
	if plan.Code == "free" || plan.PriceIDR <= 0 || plan.DurationDays <= 0 {
		return true
	}
	return false
}