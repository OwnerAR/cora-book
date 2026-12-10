package service

import (
	"context"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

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