package handler

import (
	"net/http"

	"github.com/qora-book/qora-book/backend/internal/model"
)

func (h *Handler) publicPlans(w http.ResponseWriter, r *http.Request) {
	list, err := h.billingSvc.ListPublicPlans(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	if list == nil {
		list = []model.PublicBillingPlan{}
	}
	writeJSON(w, http.StatusOK, list)
}