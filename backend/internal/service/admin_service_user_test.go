package service

import (
	"errors"
	"fmt"
	"testing"

	"github.com/jackc/pgx/v5/pgconn"
)

func TestMapUserDBErr_duplicateEmail(t *testing.T) {
	pg := &pgconn.PgError{Code: "23505", ConstraintName: "users_email_key"}
	got := mapUserDBErr(pg)
	want := "email sudah terdaftar — gunakan alamat lain"
	if got.Error() != want {
		t.Fatalf("got %q want %q", got.Error(), want)
	}
}

func TestMapUserDBErr_other(t *testing.T) {
	err := fmt.Errorf("lain")
	if mapUserDBErr(err) != err {
		t.Fatal("expected same error")
	}
	pg := &pgconn.PgError{Code: "23505", ConstraintName: "other"}
	if !errors.Is(mapUserDBErr(pg), pg) {
		t.Fatal("expected pg error passthrough")
	}
}