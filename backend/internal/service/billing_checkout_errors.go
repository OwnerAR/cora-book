package service

import (
	"errors"
	"net/http"
	"strings"
)

// ErrOnlinePaymentUnavailable — pembayaran online belum diaktifkan oleh penyedia platform.
var ErrOnlinePaymentUnavailable = errors.New(
	"pembayaran online belum tersedia untuk sementara. hubungi penyedia layanan anda untuk upgrade paket",
)

const checkoutGenericMsg = "pembayaran tidak dapat diproses. coba lagi nanti atau hubungi penyedia layanan anda"

// CheckoutHTTPError maps checkout failures to user-facing copy and HTTP status.
func CheckoutHTTPError(err error) (message string, status int) {
	if err == nil {
		return "", http.StatusOK
	}
	if errors.Is(err, ErrOnlinePaymentUnavailable) {
		return ErrOnlinePaymentUnavailable.Error(), http.StatusServiceUnavailable
	}
	msg := strings.TrimSpace(err.Error())
	switch msg {
	case "sesi tidak valid",
		"paket tidak ditemukan",
		"paket tidak dapat dibeli":
		return msg, http.StatusBadRequest
	}
	lower := strings.ToLower(msg)
	if strings.Contains(lower, "midtrans") ||
		strings.Contains(lower, "kunci server") ||
		strings.Contains(lower, "signature") {
		return checkoutGenericMsg, http.StatusServiceUnavailable
	}
	if msg != "" {
		return msg, http.StatusBadRequest
	}
	return checkoutGenericMsg, http.StatusInternalServerError
}