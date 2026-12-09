package service

import (
	"context"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/shopspring/decimal"
)

func (s *Service) ListBranchLoans(ctx context.Context, status, branchID string) ([]model.BranchLoan, error) {
	status = strings.TrimSpace(status)
	branchID = strings.TrimSpace(branchID)
	return s.repo.ListBranchLoans(ctx, status, branchID)
}

type CreateBranchLoanInput struct {
	FromBranchID        string
	ToBranchID          string
	FromBalanceSourceID string
	ToBalanceSourceID   string
	Amount              decimal.Decimal
	ExternalRef         string
	Note                string
}

func (s *Service) CreateBranchLoan(ctx context.Context, in CreateBranchLoanInput) (model.BranchLoan, error) {
	u, ok := auth.UserFromContext(ctx)
	createdBy := ""
	if ok {
		createdBy = u.ID
	}
	return s.repo.DisburseBranchLoan(ctx, model.BranchLoanDisburseInput{
		FromBranchID:        in.FromBranchID,
		ToBranchID:          in.ToBranchID,
		FromBalanceSourceID: in.FromBalanceSourceID,
		ToBalanceSourceID:   in.ToBalanceSourceID,
		Amount:              in.Amount,
		ExternalRef:         strings.TrimSpace(in.ExternalRef),
		Note:                strings.TrimSpace(in.Note),
		CreatedByUserID:     createdBy,
	})
}

type SettleBranchLoanInput struct {
	BorrowerBalanceSourceID string
	ExternalRef             string
	Note                    string
}

func (s *Service) SettleBranchLoan(ctx context.Context, loanID string, in SettleBranchLoanInput) (model.BranchLoan, error) {
	bl, err := s.repo.SettleBranchLoan(ctx, loanID,
		strings.TrimSpace(in.BorrowerBalanceSourceID),
		strings.TrimSpace(in.ExternalRef),
		strings.TrimSpace(in.Note),
	)
	if err == repository.ErrNotFound {
		return model.BranchLoan{}, err // handler maps message
	}
	return bl, err
}