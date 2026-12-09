package handler

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type createBranchLoanBody struct {
	FromBranchID        string `json:"fromBranchId"`
	ToBranchID          string `json:"toBranchId"`
	FromBalanceSourceID string `json:"fromBalanceSourceId"`
	ToBalanceSourceID   string `json:"toBalanceSourceId"`
	Amount              string `json:"amount"`
	ExternalRef         string `json:"externalRef"`
	Note                string `json:"note"`
}

func (h *AdminHandler) listBranchLoans(w http.ResponseWriter, r *http.Request) {
	status := r.URL.Query().Get("status")
	branchID := r.URL.Query().Get("branchId")
	list, err := h.book.ListBranchLoans(r.Context(), status, branchID)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *AdminHandler) createBranchLoan(w http.ResponseWriter, r *http.Request) {
	var body createBranchLoanBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	amt, err := decimal.NewFromString(body.Amount)
	if err != nil || amt.LessThanOrEqual(decimal.Zero) {
		writeErr(w, http.StatusBadRequest, "nominal tidak valid")
		return
	}
	bl, err := h.book.CreateBranchLoan(r.Context(), service.CreateBranchLoanInput{
		FromBranchID:        body.FromBranchID,
		ToBranchID:          body.ToBranchID,
		FromBalanceSourceID: body.FromBalanceSourceID,
		ToBalanceSourceID:   body.ToBalanceSourceID,
		Amount:              amt,
		ExternalRef:         body.ExternalRef,
		Note:                body.Note,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, bl)
}

type settleBranchLoanBody struct {
	BorrowerBalanceSourceId string `json:"borrowerBalanceSourceId"`
	ExternalRef             string `json:"externalRef"`
	Note                    string `json:"note"`
}

func (h *AdminHandler) settleBranchLoan(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body settleBranchLoanBody
	_ = json.NewDecoder(r.Body).Decode(&body)
	bl, err := h.book.SettleBranchLoan(r.Context(), id, service.SettleBranchLoanInput{
		BorrowerBalanceSourceID: body.BorrowerBalanceSourceId,
		ExternalRef:             body.ExternalRef,
		Note:                    body.Note,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, bl)
}