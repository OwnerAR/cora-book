package handler

import (
	"net/http"

	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type lakupandaiTarikBody struct {
	LakupandaiSourceID string `json:"lakupandaiSourceId"`
	Amount             string `json:"amount"`
	Fee                string `json:"fee"`
	ExternalRef        string `json:"externalRef"`
	Note               string `json:"note"`
}

func (h *Handler) lakupandaiTarikTunai(w http.ResponseWriter, r *http.Request) {
	var body lakupandaiTarikBody
	if err := jsonNewDecoder(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	amount, err := decimal.NewFromString(body.Amount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "nominal tidak valid")
		return
	}
	fee := decimal.Zero
	if body.Fee != "" {
		fee, err = decimal.NewFromString(body.Fee)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "komisi tidak valid")
			return
		}
	}
	tx, err := h.svc.LakupandaiTarikTunai(r.Context(), body.LakupandaiSourceID, amount, fee, body.ExternalRef, body.Note)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, tx)
}

type lakupandaiTransferBody struct {
	BankSourceID       string `json:"bankSourceId"`
	LakupandaiSourceID string `json:"lakupandaiSourceId"`
	Amount             string `json:"amount"`
	Commission         string `json:"commission"`
	ExternalRef        string `json:"externalRef"`
	Note               string `json:"note"`
}

func (h *Handler) lakupandaiTransfer(w http.ResponseWriter, r *http.Request) {
	var body lakupandaiTransferBody
	if err := jsonNewDecoder(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	amount, err := decimal.NewFromString(body.Amount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "nominal tidak valid")
		return
	}
	commission := decimal.Zero
	if body.Commission != "" {
		commission, err = decimal.NewFromString(body.Commission)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "komisi tidak valid")
			return
		}
	}
	err = h.svc.LakupandaiTransfer(r.Context(), service.LakupandaiTransferInput{
		BankSourceID:       body.BankSourceID,
		LakupandaiSourceID: body.LakupandaiSourceID,
		Amount:             amount,
		Commission:         commission,
		ExternalRef:        body.ExternalRef,
		Note:               body.Note,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]bool{"ok": true})
}