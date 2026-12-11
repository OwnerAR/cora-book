package handler

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type InventoryHandler struct {
	inv *service.InventoryService
}

func NewInventoryHandler(inv *service.InventoryService) *InventoryHandler {
	return &InventoryHandler{inv: inv}
}

func (h *InventoryHandler) MountAPI(r chi.Router) {
	r.Get("/inventory/variants", h.listVariants)
	r.Get("/inventory/stock", h.stockBranch)
	r.Get("/inventory/activation-profiles", h.listProfiles)
	r.Post("/inventory/sell/act", h.sellAct)
	r.Post("/inventory/sell/ready", h.sellReady)
	r.Post("/inventory/sell/accessory", h.sellAccessory)
	r.Post("/inventory/sell/fuel", h.sellFuel)
}

func (h *InventoryHandler) MountAdmin(r chi.Router) {
	r.Get("/inventory/variants", h.listVariantsAdmin)
	r.Post("/inventory/variants", h.createVariant)
	r.Get("/inventory/stock", h.allStock)
	r.Post("/inventory/stock/receive", h.receiveStock)
	r.Get("/inventory/stock/batches", h.listStockBatches)
	r.Get("/inventory/activation-profiles", h.listProfilesAdmin)
	r.Post("/inventory/activation-profiles", h.createProfile)
	r.Get("/inventory/voucher-sales", h.voucherSales)
}

func (h *InventoryHandler) listVariants(w http.ResponseWriter, r *http.Request) {
	list, err := h.inv.ListVariants(r.Context())
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *InventoryHandler) listVariantsAdmin(w http.ResponseWriter, r *http.Request) {
	list, err := h.inv.ListVariantsAdmin(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *InventoryHandler) stockBranch(w http.ResponseWriter, r *http.Request) {
	list, err := h.inv.StockForBranch(r.Context())
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *InventoryHandler) allStock(w http.ResponseWriter, r *http.Request) {
	list, err := h.inv.AllStock(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *InventoryHandler) listProfiles(w http.ResponseWriter, r *http.Request) {
	list, err := h.inv.ListProfiles(r.Context())
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *InventoryHandler) listProfilesAdmin(w http.ResponseWriter, r *http.Request) {
	list, err := h.inv.ListProfilesAdmin(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type createVariantBody struct {
	Name             string `json:"name"`
	Provider         string `json:"provider"`
	VariantType      string `json:"variantType"`
	CostPrice        string `json:"costPrice"`
	DefaultSellPrice string `json:"defaultSellPrice"`
}

func (h *InventoryHandler) createVariant(w http.ResponseWriter, r *http.Request) {
	var body createVariantBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	cost, err := decimal.NewFromString(body.CostPrice)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "HPP tidak valid")
		return
	}
	v := model.ProductVariant{Name: body.Name, Provider: body.Provider, VariantType: body.VariantType, CostPrice: cost}
	if body.DefaultSellPrice != "" {
		dsp, err := decimal.NewFromString(body.DefaultSellPrice)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "harga jual default tidak valid")
			return
		}
		v.DefaultSellPrice = dsp
	}
	out, err := h.inv.CreateVariant(r.Context(), v)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, out)
}

type receiveStockBody struct {
	VariantID     string `json:"variantId"`
	BranchID      string `json:"branchId"`
	Qty           int    `json:"qty"`
	UnitCost      string `json:"unitCost"`
	CashSourceID  string `json:"cashSourceId"`
	TotalPaid     string `json:"totalPaid"`
	Note          string `json:"note"`
}

func (h *InventoryHandler) receiveStock(w http.ResponseWriter, r *http.Request) {
	var body receiveStockBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if body.TotalPaid != "" || body.CashSourceID != "" {
		totalPaid, err := decimal.NewFromString(body.TotalPaid)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "total bayar tidak valid")
			return
		}
		if err := h.inv.ReceiveFuelStock(r.Context(), body.VariantID, body.BranchID, body.CashSourceID, body.Qty, totalPaid, body.Note); err != nil {
			writeErr(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
		return
	}
	var unitCost decimal.Decimal
	if body.UnitCost != "" {
		var err error
		unitCost, err = decimal.NewFromString(body.UnitCost)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "HPP per lembar tidak valid")
			return
		}
	}
	if err := h.inv.ReceiveStock(r.Context(), body.VariantID, body.BranchID, body.Qty, unitCost, body.Note); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *InventoryHandler) listStockBatches(w http.ResponseWriter, r *http.Request) {
	list, err := h.inv.ListStockBatches(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type createProfileBody struct {
	Name              string `json:"name"`
	Provider          string `json:"provider"`
	BlankVariantID    string `json:"blankVariantId"`
	DefaultPpobAmount string `json:"defaultPpobAmount"`
	DefaultSellPrice  string `json:"defaultSellPrice"`
}

func (h *InventoryHandler) createProfile(w http.ResponseWriter, r *http.Request) {
	var body createProfileBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	ppob, err := decimal.NewFromString(body.DefaultPpobAmount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "nominal PPOB tidak valid")
		return
	}
	p := model.ActivationProfile{
		Name: body.Name, Provider: body.Provider, BlankVariantID: body.BlankVariantID,
		DefaultPpobAmount: ppob,
	}
	if body.DefaultSellPrice != "" {
		dsp, err := decimal.NewFromString(body.DefaultSellPrice)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "harga jual tidak valid")
			return
		}
		p.DefaultSellPrice = dsp
	}
	out, err := h.inv.CreateProfile(r.Context(), p)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, out)
}

type sellActBody struct {
	BlankVariantID string `json:"blankVariantId"`
	PpobSourceID   string `json:"ppobSourceId"`
	CashSourceID   string `json:"cashSourceId"`
	PpobAmount     string `json:"ppobAmount"`
	SellAmount     string `json:"sellAmount"`
	Qty            int    `json:"qty"`
	ProfileID      string `json:"profileId"`
	ExternalRef    string `json:"externalRef"`
	Note           string `json:"note"`
}

func (h *InventoryHandler) sellAct(w http.ResponseWriter, r *http.Request) {
	var body sellActBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	ppob, err := decimal.NewFromString(body.PpobAmount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "nominal PPOB tidak valid")
		return
	}
	sell, err := decimal.NewFromString(body.SellAmount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "harga jual tidak valid")
		return
	}
	sale, err := h.inv.SellAct(r.Context(), service.SellActInput{
		BlankVariantID: body.BlankVariantID,
		PpobSourceID:   body.PpobSourceID,
		CashSourceID:   body.CashSourceID,
		PpobAmount:     ppob,
		SellAmount:     sell,
		Qty:            body.Qty,
		ProfileID:      body.ProfileID,
		ExternalRef:    body.ExternalRef,
		Note:           body.Note,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, sale)
}

type sellReadyBody struct {
	ReadyVariantID string `json:"readyVariantId"`
	CashSourceID   string `json:"cashSourceId"`
	SellAmount     string `json:"sellAmount"`
	Qty            int    `json:"qty"`
	Note           string `json:"note"`
}

func (h *InventoryHandler) sellReady(w http.ResponseWriter, r *http.Request) {
	var body sellReadyBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	sell, err := decimal.NewFromString(body.SellAmount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "harga jual tidak valid")
		return
	}
	sale, err := h.inv.SellReady(r.Context(), service.SellReadyInput{
		ReadyVariantID: body.ReadyVariantID,
		CashSourceID:   body.CashSourceID,
		SellAmount:     sell,
		Qty:            body.Qty,
		Note:           body.Note,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, sale)
}

type sellAccessoryBody struct {
	VariantID    string `json:"variantId"`
	CashSourceID string `json:"cashSourceId"`
	SellAmount   string `json:"sellAmount"`
	Qty          int    `json:"qty"`
	Note         string `json:"note"`
}

func (h *InventoryHandler) sellAccessory(w http.ResponseWriter, r *http.Request) {
	var body sellAccessoryBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	sell, err := decimal.NewFromString(body.SellAmount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "harga jual tidak valid")
		return
	}
	sale, err := h.inv.SellAccessory(r.Context(), service.SellAccessoryInput{
		VariantID:    body.VariantID,
		CashSourceID: body.CashSourceID,
		SellAmount:   sell,
		Qty:          body.Qty,
		Note:         body.Note,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, sale)
}

func (h *InventoryHandler) sellFuel(w http.ResponseWriter, r *http.Request) {
	var body sellAccessoryBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	sell, err := decimal.NewFromString(body.SellAmount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "harga jual tidak valid")
		return
	}
	sale, err := h.inv.SellFuelRetail(r.Context(), service.SellFuelInput{
		VariantID:    body.VariantID,
		CashSourceID: body.CashSourceID,
		SellAmount:   sell,
		Qty:          body.Qty,
		Note:         body.Note,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, sale)
}

func (h *InventoryHandler) voucherSales(w http.ResponseWriter, r *http.Request) {
	list, err := h.inv.ListSales(r.Context(), true)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}