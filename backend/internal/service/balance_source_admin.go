package service

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5/pgconn"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

var validBalanceKinds = map[string]bool{
	"cash": true, "ppob": true, "bank": true, "agent": true,
}

func mapBalanceSourceDBErr(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return fmt.Errorf("nama akun sudah dipakai di cabang ini")
	}
	return err
}

type CreateBalanceSourceInput struct {
	Name     string
	Kind     string
	Provider string
}

type UpdateBalanceSourceInput struct {
	Name     string
	Provider string
}

func (s *Service) CreateBalanceSource(ctx context.Context, in CreateBalanceSourceInput) (model.BalanceSource, error) {
	name := strings.TrimSpace(in.Name)
	if name == "" {
		return model.BalanceSource{}, fmt.Errorf("nama akun wajib diisi")
	}
	kind := strings.TrimSpace(in.Kind)
	if !validBalanceKinds[kind] {
		return model.BalanceSource{}, fmt.Errorf("jenis akun tidak valid")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.BalanceSource{}, err
	}
	b, err := s.repo.CreateBalanceSource(ctx, bid, name, kind, strings.TrimSpace(in.Provider))
	if err != nil {
		return model.BalanceSource{}, mapBalanceSourceDBErr(err)
	}
	return b, nil
}

func (s *Service) UpdateBalanceSource(ctx context.Context, id string, in UpdateBalanceSourceInput) (model.BalanceSource, error) {
	name := strings.TrimSpace(in.Name)
	if name == "" {
		return model.BalanceSource{}, fmt.Errorf("nama akun wajib diisi")
	}
	bid, err := branchFromContext(ctx)
	if err != nil {
		return model.BalanceSource{}, err
	}
	b, err := s.repo.UpdateBalanceSource(ctx, bid, id, name, strings.TrimSpace(in.Provider))
	if err == repository.ErrNotFound {
		return model.BalanceSource{}, fmt.Errorf("akun tidak ditemukan")
	}
	if err != nil {
		return model.BalanceSource{}, mapBalanceSourceDBErr(err)
	}
	return b, nil
}

func (s *Service) DeleteBalanceSource(ctx context.Context, id string) error {
	bid, err := branchFromContext(ctx)
	if err != nil {
		return err
	}
	hasTx, err := s.repo.BalanceSourceHasTransactions(ctx, bid, id)
	if err != nil {
		return err
	}
	if hasTx {
		return fmt.Errorf("akun masih punya riwayat transaksi — tidak bisa dihapus")
	}
	ref, err := s.repo.BalanceSourceReferencedByInventory(ctx, id)
	if err != nil {
		return err
	}
	if ref {
		return fmt.Errorf("akun masih dipakai pengaturan stok voucher — ubah dulu di admin stok")
	}
	err = s.repo.DeleteBalanceSource(ctx, bid, id)
	if err == repository.ErrNotFound {
		return fmt.Errorf("akun tidak ditemukan")
	}
	return err
}