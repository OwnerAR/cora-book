package handler

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type consignmentSaleBody struct {
	StockID      string `json:"stockId"`
	SaleAmount   string `json:"saleAmount"`
	Commission   string `json:"commission"`
	CashSourceID string `json:"cashSourceId"`
}

func (h *Handler) consignmentSale(w http.ResponseWriter, r *http.Request) {
	var body consignmentSaleBody
	if err := jsonNewDecoder(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	sale, err := decimal.NewFromString(body.SaleAmount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "harga laku tidak valid")
		return
	}
	commission, err := decimal.NewFromString(body.Commission)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "komisi tidak valid")
		return
	}
	p, err := h.svc.RecordConsignmentSale(r.Context(), service.ConsignmentSaleInput{
		StockID: body.StockID, SaleAmount: sale, Commission: commission, CashSourceID: body.CashSourceID,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, p)
}

func (h *Handler) listConsignmentStock(w http.ResponseWriter, r *http.Request) {
	// Default: semua baris termasuk qty=0. ?saleOnly=1 untuk dropdown laku saja.
	includeZero := r.URL.Query().Get("saleOnly") != "1"
	list, err := h.svc.ListConsignmentStock(r.Context(), includeZero)
	if err != nil {
		h.fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type consignmentReceiveBody struct {
	SupplierName string `json:"supplierName"`
	ProductName  string `json:"productName"`
	Qty          int    `json:"qty"`
	Note         string `json:"note"`
}

func (h *Handler) receiveConsignmentStock(w http.ResponseWriter, r *http.Request) {
	var body consignmentReceiveBody
	if err := jsonNewDecoder(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	s, err := h.svc.ReceiveConsignmentStock(r.Context(), body.SupplierName, body.ProductName, body.Note, body.Qty)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, s)
}

func (h *Handler) listConsignmentPayables(w http.ResponseWriter, r *http.Request) {
	status := r.URL.Query().Get("status")
	list, err := h.svc.ListConsignmentPayables(r.Context(), status)
	if err != nil {
		h.fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type consignmentSettleBody struct {
	CashSourceID string `json:"cashSourceId"`
	Note         string `json:"note"`
}

func (h *Handler) settleConsignmentPayable(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body consignmentSettleBody
	if err := jsonNewDecoder(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	p, err := h.svc.SettleConsignmentPayable(r.Context(), id, body.CashSourceID, body.Note)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, p)
}