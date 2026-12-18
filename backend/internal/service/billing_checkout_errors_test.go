package service

import (
	"errors"
	"net/http"
	"strings"
	"testing"
)

func TestCheckoutHTTPError_onlineUnavailable(t *testing.T) {
	msg, code := CheckoutHTTPError(ErrOnlinePaymentUnavailable)
	if code != http.StatusServiceUnavailable {
		t.Fatalf("status=%d", code)
	}
	if strings.Contains(strings.ToLower(msg), "midtrans") {
		t.Fatalf("leaked jargon: %q", msg)
	}
}

func TestCheckoutHTTPError_midtransJargon(t *testing.T) {
	msg, code := CheckoutHTTPError(errors.New("kunci server Midtrans belum dikonfigurasi"))
	if code != http.StatusServiceUnavailable {
		t.Fatalf("status=%d", code)
	}
	if strings.Contains(strings.ToLower(msg), "kunci server") {
		t.Fatalf("sanitized: %q", msg)
	}
}

func TestCheckoutHTTPError_business(t *testing.T) {
	msg, code := CheckoutHTTPError(errors.New("paket tidak ditemukan"))
	if code != http.StatusBadRequest || msg != "paket tidak ditemukan" {
		t.Fatalf("%d %q", code, msg)
	}
}