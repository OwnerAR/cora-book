package handler

import (
	"net/http"

	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type lakupandaiTarikBody struct {
	LakupandaiSourceID string `json:"lakupandaiSourceId"`
	CommissionSourceID string `json:"commissionSourceId"`
	Amount             string `json:"amount"`
	Fee                string `json:"fee"`
	AdminFee           string `json:"adminFee"`
	AdminCashSourceID  string `json:"adminCashSourceId"`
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
	fee, err := parseOptionalDecimal(body.Fee)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "komisi tidak valid")
		return
	}
	adminFee, err := parseOptionalDecimal(body.AdminFee)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "biaya admin tidak valid")
		return
	}
	tx, err := h.svc.LakupandaiTarikTunai(r.Context(), service.LakupandaiTarikInput{
		LakupandaiSourceID: body.LakupandaiSourceID,
		CommissionSourceID: body.CommissionSourceID,
		Amount:             amount,
		Fee:                fee,
		AdminFee:           adminFee,
		AdminCashSourceID:  body.AdminCashSourceID,
		ExternalRef:        body.ExternalRef,
		Note:               body.Note,
	})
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
	AdminFee           string `json:"adminFee"`
	AdminCashSourceID  string `json:"adminCashSourceId"`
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
	commission, err := parseOptionalDecimal(body.Commission)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "komisi tidak valid")
		return
	}
	adminFee, err := parseOptionalDecimal(body.AdminFee)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "biaya admin tidak valid")
		return
	}
	err = h.svc.LakupandaiTransfer(r.Context(), service.LakupandaiTransferInput{
		BankSourceID:       body.BankSourceID,
		LakupandaiSourceID: body.LakupandaiSourceID,
		Amount:             amount,
		Commission:         commission,
		AdminFee:           adminFee,
		AdminCashSourceID:  body.AdminCashSourceID,
		ExternalRef:        body.ExternalRef,
		Note:               body.Note,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]bool{"ok": true})
}

func parseOptionalDecimal(s string) (decimal.Decimal, error) {
	if s == "" {
		return decimal.Zero, nil
	}
	return decimal.NewFromString(s)
}