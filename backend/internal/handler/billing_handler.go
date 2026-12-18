package handler

import (
	"encoding/json"
	"io"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/service"
)

type BillingHandler struct {
	billing *service.BillingService
}

func NewBillingHandler(billing *service.BillingService) *BillingHandler {
	return &BillingHandler{billing: billing}
}

func (h *BillingHandler) MountPublic(r chi.Router) {
	r.Post("/midtrans/notification", h.midtransNotification)
}

func (h *BillingHandler) MountAdmin(r chi.Router) {
	r.Get("/status", h.status)
	r.Get("/plans", h.plans)
	r.Get("/invoices", h.invoices)
	r.Post("/checkout", h.checkout)
}

func (h *BillingHandler) status(w http.ResponseWriter, r *http.Request) {
	s, err := h.billing.Status(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *BillingHandler) plans(w http.ResponseWriter, r *http.Request) {
	list, err := h.billing.ListPlans(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *BillingHandler) invoices(w http.ResponseWriter, r *http.Request) {
	list, err := h.billing.ListInvoices(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *BillingHandler) checkout(w http.ResponseWriter, r *http.Request) {
	var body struct {
		PlanCode string `json:"planCode"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	res, err := h.billing.Checkout(r.Context(), body.PlanCode)
	if err != nil {
		msg, status := service.CheckoutHTTPError(err)
		writeErr(w, status, msg)
		return
	}
	writeJSON(w, http.StatusOK, res)
}

func (h *BillingHandler) midtransNotification(w http.ResponseWriter, r *http.Request) {
	raw, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
	if err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	var n model.MidtransNotification
	if err := json.Unmarshal(raw, &n); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.billing.HandleMidtransNotification(r.Context(), n, raw); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "ok"})
}