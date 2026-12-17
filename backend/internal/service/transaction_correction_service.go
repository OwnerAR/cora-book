package service

import (
	"context"
	"fmt"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

func (s *Service) ListTransactionGroup(ctx context.Context, transactionID string) ([]model.Transaction, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListTransactionGroup(ctx, bid, transactionID)
}

func (s *Service) TransactionSaleContext(ctx context.Context, transactionID string) (*model.TransactionSaleContext, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.SaleContextForTransaction(ctx, bid, transactionID)
}

func (s *Service) VoidTransaction(ctx context.Context, transactionID, reason string) (model.TransactionCorrectionResult, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	u, ok := auth.UserFromContext(ctx)
	userID := ""
	if ok {
		userID = u.ID
	}
	return s.repo.VoidTransactionGroup(ctx, bid, transactionID, userID, reason)
}

func (s *Service) RefundTransaction(ctx context.Context, transactionID string, amount decimal.Decimal, balanceSourceID, note, reason string) (model.TransactionCorrectionResult, error) {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.TransactionCorrectionResult{}, err
	}
	return s.repo.RefundTransaction(ctx, bid, transactionID, strings.TrimSpace(balanceSourceID), amount, note, strings.TrimSpace(reason))
}

func (s *Service) RequestTransactionCorrection(
	ctx context.Context,
	transactionID, requestType string,
	refundAmount *decimal.Decimal,
	reason string,
) error {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return err
	}
	reason = strings.TrimSpace(reason)
	if reason == "" {
		return fmt.Errorf("alasan wajib diisi")
	}
	if requestType != model.CorrectionRequestTypeVoid && requestType != model.CorrectionRequestTypeRefund {
		return fmt.Errorf("jenis permintaan tidak valid")
	}
	if refundAmount != nil && refundAmount.LessThanOrEqual(decimal.Zero) {
		return fmt.Errorf("nominal refund harus lebih dari nol")
	}
	u, _ := auth.UserFromContext(ctx)
	return s.repo.RequestTransactionCorrection(ctx, bid, transactionID, u.ID, requestType, refundAmount, reason)
}