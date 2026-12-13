package repository

import (
	"context"
	"os"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestAllocateTxnSeqTx_sequentialPerBranch(t *testing.T) {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		t.Skip("DATABASE_URL tidak di-set — lewati tes integrasi penomoran")
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatalf("pool: %v", err)
	}
	defer pool.Close()

	var branchID string
	err = pool.QueryRow(ctx, `SELECT id::text FROM branches ORDER BY created_at LIMIT 1`).Scan(&branchID)
	if err != nil {
		t.Skipf("belum ada cabang di DB: %v", err)
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback(ctx)

	repo := &Repository{pool: pool}
	a, err := repo.allocateTxnSeqTx(ctx, tx, branchID)
	if err != nil {
		t.Fatal(err)
	}
	b, err := repo.allocateTxnSeqTx(ctx, tx, branchID)
	if err != nil {
		t.Fatal(err)
	}
	if b != a+1 {
		t.Fatalf("urutan dalam tx: got %d lalu %d, want %d lalu %d", a, b, a, a+1)
	}

	otherBranch := uuid.New().String()
	testBranchName := "Tes penomoran " + uuid.New().String()
	_, err = pool.Exec(ctx, `INSERT INTO branches (id, name) VALUES ($1::uuid, $2)`, otherBranch, testBranchName)
	if err != nil {
		t.Skipf("tidak bisa buat cabang tes: %v", err)
	}
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `DELETE FROM branch_transaction_counters WHERE branch_id = $1::uuid`, otherBranch)
		_, _ = pool.Exec(context.Background(), `DELETE FROM branches WHERE id = $1::uuid`, otherBranch)
	})

	c, err := repo.allocateTxnSeqTx(ctx, tx, otherBranch)
	if err != nil {
		t.Fatal(err)
	}
	if c != 1 {
		t.Fatalf("cabang baru harus mulai dari 1, got %d", c)
	}
}