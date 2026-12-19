package model

import "time"

type OrganizationProfile struct {
	ID           string `json:"id"`
	Name         string `json:"name"`
	Slug         string `json:"slug"`
	OwnerName    string `json:"ownerName"`
	Address      string `json:"address"`
	ContactEmail string `json:"contactEmail"`
	ContactPhone string `json:"contactPhone"`
	BusinessType string `json:"businessType"`
	Description  string `json:"description"`
}

type PatchOrganizationProfileInput struct {
	Name         string `json:"name"`
	OwnerName    string `json:"ownerName"`
	Address      string `json:"address"`
	ContactEmail string `json:"contactEmail"`
	ContactPhone string `json:"contactPhone"`
	BusinessType string `json:"businessType"`
	Description  string `json:"description"`
}

type OrganizationSummary struct {
	ID             string     `json:"id"`
	Name           string     `json:"name"`
	Slug           string     `json:"slug"`
	Status         string     `json:"status"`
	PlanCode       string     `json:"planCode"`
	PlanName       string     `json:"planName"`
	PlanExpiresAt  *time.Time `json:"planExpiresAt,omitempty"`
	BillingStatus  string     `json:"billingStatus"`
	BranchCount    int        `json:"branchCount"`
	UserCount      int        `json:"userCount"`
	CreatedAt      time.Time  `json:"createdAt"`
}

type PatchOrganizationInput struct {
	Status               *string    `json:"status,omitempty"`
	PlanID               *string    `json:"planId,omitempty"`
	PlanExpiresAt        *time.Time `json:"planExpiresAt,omitempty"`
	ClearPlanExpiresAt   *bool      `json:"clearPlanExpiresAt,omitempty"`
	BillingStatus        *string    `json:"billingStatus,omitempty"`
}

type BillingPlan struct {
	ID           string `json:"id"`
	Code         string `json:"code"`
	Name         string `json:"name"`
	PriceIDR     int64  `json:"priceIdr"`
	DurationDays int    `json:"durationDays"`
	MaxBranches  int    `json:"maxBranches"`
	MaxUsers     int    `json:"maxUsers"`
	IsActive     bool   `json:"isActive"`
	SortOrder    int    `json:"sortOrder"`
}

// PublicBillingPlan — katalog marketing tanpa id internal.
type PublicBillingPlan struct {
	Code         string `json:"code"`
	Name         string `json:"name"`
	PriceIDR     int64  `json:"priceIdr"`
	DurationDays int    `json:"durationDays"`
	MaxBranches  int    `json:"maxBranches"`
	MaxUsers     int    `json:"maxUsers"`
}

func PublicPlansFromBilling(plans []BillingPlan) []PublicBillingPlan {
	out := make([]PublicBillingPlan, 0, len(plans))
	for _, p := range plans {
		if !p.IsActive {
			continue
		}
		out = append(out, PublicBillingPlan{
			Code: p.Code, Name: p.Name, PriceIDR: p.PriceIDR,
			DurationDays: p.DurationDays, MaxBranches: p.MaxBranches, MaxUsers: p.MaxUsers,
		})
	}
	return out
}

type BillingPlanInput struct {
	Code         string `json:"code"`
	Name         string `json:"name"`
	PriceIDR     int64  `json:"priceIdr"`
	DurationDays int    `json:"durationDays"`
	MaxBranches  int    `json:"maxBranches"`
	MaxUsers     int    `json:"maxUsers"`
	IsActive     bool   `json:"isActive"`
	SortOrder    int    `json:"sortOrder"`
}

type BillingInvoice struct {
	ID              string     `json:"id"`
	OrganizationID  string     `json:"organizationId,omitempty"`
	OrganizationName string    `json:"organizationName,omitempty"`
	PlanCode        string     `json:"planCode"`
	AmountIDR       int64      `json:"amountIdr"`
	Status          string     `json:"status"`
	MidtransOrderID string     `json:"midtransOrderId"`
	PaidAt          *time.Time `json:"paidAt,omitempty"`
	CreatedAt       time.Time  `json:"createdAt"`
}

type BillingStatusResponse struct {
	PlanCode               string     `json:"planCode"`
	PlanName               string     `json:"planName"`
	BillingStatus          string     `json:"billingStatus"`
	PlanExpiresAt          *time.Time `json:"planExpiresAt,omitempty"`
	BranchCount            int        `json:"branchCount"`
	MaxBranches            int        `json:"maxBranches"`
	UserCount              int        `json:"userCount"`
	MaxUsers               int        `json:"maxUsers"`
	WriteBlocked           bool       `json:"writeBlocked"`
	GraceDays              int        `json:"graceDays"`
	OnlinePaymentEnabled   bool       `json:"onlinePaymentEnabled"`
}

type BillingCheckoutResponse struct {
	InvoiceID  string `json:"invoiceId"`
	SnapToken  string `json:"snapToken"`
	ClientKey  string `json:"clientKey"`
	IsProduction bool `json:"isProduction"`
}

type PlatformRegistrationSettings struct {
	PublicRegistrationEnabled bool `json:"publicRegistrationEnabled"`
}

type PlatformBillingSettings struct {
	ClientKey         string `json:"clientKey"`
	HasServerKey      bool   `json:"hasServerKey"`
	IsProduction      bool   `json:"isProduction"`
	GraceDays         int    `json:"graceDays"`
}

type PlatformFirebaseSettings struct {
	Enabled                 bool   `json:"enabled"`
	APIKey                  string `json:"apiKey"`
	AuthDomain              string `json:"authDomain"`
	ProjectID               string `json:"projectId"`
	MessagingSenderID       string `json:"messagingSenderId"`
	WebAppID                string `json:"webAppId"`
	WebMeasurementID        string `json:"webMeasurementId"`
	LandingAppID            string `json:"landingAppId"`
	LandingMeasurementID    string `json:"landingMeasurementId"`
	ServiceAccountConfigured bool  `json:"serviceAccountConfigured"`
}

type PlatformFirebaseSettingsInput struct {
	Enabled              bool   `json:"enabled"`
	APIKey               string `json:"apiKey"`
	AuthDomain           string `json:"authDomain"`
	ProjectID            string `json:"projectId"`
	MessagingSenderID    string `json:"messagingSenderId"`
	WebAppID             string `json:"webAppId"`
	WebMeasurementID     string `json:"webMeasurementId"`
	LandingAppID         string `json:"landingAppId"`
	LandingMeasurementID string `json:"landingMeasurementId"`
	ServiceAccountJSON   string `json:"serviceAccountJson"`
}

type MidtransNotification struct {
	OrderID           string `json:"order_id"`
	StatusCode        string `json:"status_code"`
	GrossAmount       string `json:"gross_amount"`
	SignatureKey      string `json:"signature_key"`
	TransactionStatus string `json:"transaction_status"`
	FraudStatus       string `json:"fraud_status"`
}