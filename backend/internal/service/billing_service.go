package service

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/billing"
	"github.com/qora-book/qora-book/backend/internal/config"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

type BillingService struct {
	authRepo *repository.AuthRepository
	authSvc  *AuthService
	platform *PlatformService
	cfg      config.Config
}

func NewBillingService(authRepo *repository.AuthRepository, authSvc *AuthService, platform *PlatformService, cfg config.Config) *BillingService {
	return &BillingService{authRepo: authRepo, authSvc: authSvc, platform: platform, cfg: cfg}
}

func (s *BillingService) Status(ctx context.Context) (model.BillingStatusResponse, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return model.BillingStatusResponse{}, err
	}
	code, name, billingStatus, expiresAt, maxBranches, maxUsers, err := s.authRepo.OrgBillingSnapshot(ctx, orgID)
	if err != nil {
		return model.BillingStatusResponse{}, err
	}
	branches, _ := s.authRepo.CountOrgBranches(ctx, orgID)
	users, _ := s.authRepo.CountOrgUsers(ctx, orgID)
	blocked, _ := s.WriteBlocked(ctx, orgID)
	payReady, _ := s.onlinePaymentEnabled(ctx)
	return model.BillingStatusResponse{
		PlanCode: code, PlanName: name, BillingStatus: billingStatus,
		PlanExpiresAt: expiresAt, BranchCount: branches, MaxBranches: maxBranches,
		UserCount: users, MaxUsers: maxUsers, WriteBlocked: blocked,
		GraceDays: billingGraceDays(ctx, s.authRepo),
		OnlinePaymentEnabled: payReady,
	}, nil
}

func (s *BillingService) midtransClientKey(ctx context.Context) string {
	clientKey, _ := s.authRepo.GetSetting(ctx, "midtrans_client_key")
	if clientKey == "" {
		clientKey = s.cfg.MidtransClientKey
	}
	return clientKey
}

func (s *BillingService) onlinePaymentEnabled(ctx context.Context) (bool, error) {
	serverKey, _, err := s.platform.resolveMidtransServerKey(ctx)
	if err != nil {
		return false, err
	}
	return billing.PaymentReady(serverKey, s.midtransClientKey(ctx)), nil
}

func (s *BillingService) ListPlans(ctx context.Context) ([]model.BillingPlan, error) {
	return s.authRepo.ListBillingPlans(ctx, true)
}

func (s *BillingService) ListPublicPlans(ctx context.Context) ([]model.PublicBillingPlan, error) {
	plans, err := s.authRepo.ListBillingPlans(ctx, true)
	if err != nil {
		return nil, err
	}
	return model.PublicPlansFromBilling(plans), nil
}

func (s *BillingService) ListInvoices(ctx context.Context) ([]model.BillingInvoice, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.authRepo.ListInvoicesByOrg(ctx, orgID)
}

func (s *BillingService) Checkout(ctx context.Context, planCode string) (model.BillingCheckoutResponse, error) {
	orgID, err := organizationFromContext(ctx)
	if err != nil {
		return model.BillingCheckoutResponse{}, err
	}
	u, ok := auth.UserFromContext(ctx)
	if !ok {
		return model.BillingCheckoutResponse{}, fmt.Errorf("sesi tidak valid")
	}
	plan, err := s.authRepo.GetBillingPlanByCode(ctx, strings.TrimSpace(planCode))
	if err != nil {
		return model.BillingCheckoutResponse{}, fmt.Errorf("paket tidak ditemukan")
	}
	if !plan.IsActive || plan.PriceIDR <= 0 {
		return model.BillingCheckoutResponse{}, fmt.Errorf("paket tidak dapat dibeli")
	}
	payReady, err := s.onlinePaymentEnabled(ctx)
	if err != nil {
		return model.BillingCheckoutResponse{}, err
	}
	if !payReady {
		return model.BillingCheckoutResponse{}, ErrOnlinePaymentUnavailable
	}
	serverKey, isProd, err := s.platform.resolveMidtransServerKey(ctx)
	if err != nil {
		return model.BillingCheckoutResponse{}, err
	}
	clientKey := s.midtransClientKey(ctx)
	orderID := fmt.Sprintf("QB-%d", time.Now().UnixNano())
	invID, err := s.authRepo.CreateBillingInvoice(ctx, orgID, plan.ID, plan.PriceIDR, orderID)
	if err != nil {
		return model.BillingCheckoutResponse{}, err
	}
	token, err := billing.CreateSnapToken(serverKey, isProd, orderID, plan.PriceIDR, plan.Name, u.Name, u.Email)
	if err != nil {
		return model.BillingCheckoutResponse{}, err
	}
	_ = s.authRepo.SetInvoiceSnapToken(ctx, invID, token)
	return model.BillingCheckoutResponse{
		InvoiceID: invID, SnapToken: token, ClientKey: clientKey, IsProduction: isProd,
	}, nil
}

func (s *BillingService) HandleMidtransNotification(ctx context.Context, n model.MidtransNotification, raw []byte) error {
	serverKey, _, err := s.platform.resolveMidtransServerKey(ctx)
	if err != nil || serverKey == "" {
		return fmt.Errorf("Midtrans belum dikonfigurasi")
	}
	if !billing.VerifyNotificationSignature(n.OrderID, n.StatusCode, n.GrossAmount, serverKey, n.SignatureKey) {
		return fmt.Errorf("signature tidak valid")
	}
	status := strings.ToLower(n.TransactionStatus)
	if status != "capture" && status != "settlement" {
		return nil
	}
	if n.FraudStatus != "" && strings.ToLower(n.FraudStatus) != "accept" {
		return nil
	}
	return s.authRepo.MarkInvoicePaid(ctx, n.OrderID, json.RawMessage(raw))
}

func (s *BillingService) WriteBlocked(ctx context.Context, orgID string) (bool, error) {
	_, _, _, expiresAt, _, _, err := s.authRepo.OrgBillingSnapshot(ctx, orgID)
	if err != nil {
		return false, err
	}
	if expiresAt == nil {
		return false, nil
	}
	grace := time.Duration(billingGraceDays(ctx, s.authRepo)) * 24 * time.Hour
	return time.Now().After(expiresAt.Add(grace)), nil
}

func (s *BillingService) AssertCanAddBranch(ctx context.Context, orgID string) error {
	code, _, _, _, maxBranches, _, err := s.authRepo.OrgBillingSnapshot(ctx, orgID)
	if err != nil {
		return err
	}
	if code == "free" && maxBranches <= 0 {
		return nil
	}
	n, err := s.authRepo.CountOrgBranches(ctx, orgID)
	if err != nil {
		return err
	}
	if n >= maxBranches {
		return fmt.Errorf("batas cabang untuk paket ini sudah tercapai (%d)", maxBranches)
	}
	return nil
}

func (s *BillingService) AssertCanAddUser(ctx context.Context, orgID string) error {
	_, _, _, _, _, maxUsers, err := s.authRepo.OrgBillingSnapshot(ctx, orgID)
	if err != nil {
		return err
	}
	n, err := s.authRepo.CountOrgUsers(ctx, orgID)
	if err != nil {
		return err
	}
	if n >= maxUsers {
		return fmt.Errorf("batas pengguna untuk paket ini sudah tercapai (%d)", maxUsers)
	}
	return nil
}