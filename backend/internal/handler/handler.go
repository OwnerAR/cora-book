package handler

import (
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/config"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/qora-book/qora-book/backend/internal/realtime"
	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type Handler struct {
	svc        *service.Service
	authSvc    *service.AuthService
	authH      *AuthHandler
	adminH     *AdminHandler
	invH       *InventoryHandler
	asstH      *AssistantHandlers
	platformH  *PlatformHandler
	billingH   *BillingHandler
	billingSvc *service.BillingService
	hub        *realtime.Hub
	log        *slog.Logger
	version    string
	cfg        config.Config
}

func New(svc *service.Service, authSvc *service.AuthService, adminSvc *service.AdminService, invSvc *service.InventoryService, asstSvc *service.AssistantService, platformSvc *service.PlatformService, billingSvc *service.BillingService, cfg config.Config, log *slog.Logger, version string) *Handler {
	return &Handler{
		svc: svc, authSvc: authSvc, billingSvc: billingSvc,
		authH:      NewAuthHandler(authSvc, cfg),
		adminH:     NewAdminHandler(adminSvc, svc),
		invH:       NewInventoryHandler(invSvc),
		asstH:      &AssistantHandlers{assistant: asstSvc},
		platformH:  NewPlatformHandler(platformSvc),
		billingH:   NewBillingHandler(billingSvc),
		log:        log, version: version, cfg: cfg,
	}
}

func (h *Handler) SetHub(hub *realtime.Hub) {
	h.hub = hub
}

func (h *Handler) Router() http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Recoverer)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   h.cfg.CORSAllowedOrigins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Content-Type", "Authorization"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	requireAuth := auth.RequireAuth(h.authSvc.SessionUser)

	// Long-lived SSE stream mounted without the 60s request timeout.
	r.Group(func(r chi.Router) {
		r.Use(requireAuth)
		r.Get("/api/events/stream", h.streamEvents)
	})

	r.Group(func(r chi.Router) {
		r.Use(middleware.Timeout(60 * time.Second))

		r.Get("/health", h.health)

		r.Route("/api/public", func(r chi.Router) {
			r.Get("/plans", h.publicPlans)
		})

		r.Route("/api/auth", func(r chi.Router) {
			h.authH.MountPublic(r)
			r.Group(func(r chi.Router) {
				r.Use(requireAuth)
				r.Patch("/me", h.authH.PatchMe)
				r.Patch("/active-cabang", h.authH.PatchActiveCabang)
			})
		})

		r.Route("/api/platform", func(r chi.Router) {
			h.platformH.MountPublic(r)
			r.Group(func(r chi.Router) {
				r.Use(requireAuth)
				r.Use(auth.RequireSuperAdmin)
				h.platformH.Mount(r)
			})
		})

		r.Route("/api/billing", func(r chi.Router) {
			h.billingH.MountPublic(r)
		})

		r.Route("/api/admin", func(r chi.Router) {
			r.Use(requireAuth)
			r.Use(auth.RequireTenantUser)
			r.Use(auth.RequireAdmin)
			h.adminH.Mount(r)
			h.invH.MountAdmin(r)
			r.Route("/billing", func(r chi.Router) {
				h.billingH.MountAdmin(r)
			})
		})

		r.Route("/api", func(r chi.Router) {
			r.Use(requireAuth)
			r.Use(auth.RequireTenantUser)
			r.Use(auth.RequireActiveSubscription(h.billingSvc.WriteBlocked))
			h.invH.MountAPI(r)
			r.Get("/meta/product-types", h.productTypes)
			r.Get("/meta/fee-recommendations", h.feeRecommendations)
			r.Get("/balance-sources", h.listBalanceSources)
			r.Get("/balances", h.balanceSummaries)
			r.Get("/transactions", h.listTransactions)
			r.Get("/transactions/paged", h.listTransactionsPaged)
			r.Get("/transactions/{id}/group", h.listTransactionGroup)
			r.Get("/transactions/{id}/sale-context", h.transactionSaleContext)
			r.Post("/transactions/{id}/correction-request", h.requestTransactionCorrection)
			r.Post("/transactions", h.createTransaction)
			r.Get("/notifications", h.listNotifications)
			r.Patch("/notifications/{id}/read", h.markNotificationRead)
			r.Post("/notifications/read-all", h.markAllNotificationsRead)
			r.Post("/agent/lakupandai/tarik-tunai", h.lakupandaiTarikTunai)
			r.Post("/agent/lakupandai/transfer", h.lakupandaiTransfer)
			r.Get("/consignment/stock", h.listConsignmentStock)
			r.Post("/consignment/stock/receive", h.receiveConsignmentStock)
			r.Post("/consignment/sales", h.consignmentSale)
			r.Get("/consignment/payables", h.listConsignmentPayables)
			r.Post("/consignment/payables/{id}/settle", h.settleConsignmentPayable)
			r.Get("/assistant/status", h.asstH.status)
			r.With(middleware.Timeout(90*time.Second)).Post("/assistant/chat", h.asstH.chat)
		})
	})

	return r
}

func (h *Handler) health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"version": h.version,
	})
}

func (h *Handler) productTypes(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, h.svc.ProductTypes())
}

func (h *Handler) feeRecommendations(w http.ResponseWriter, r *http.Request) {
	list, err := h.svc.ListFeeRecommendations(r.Context())
	if err != nil {
		h.fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *Handler) listBalanceSources(w http.ResponseWriter, r *http.Request) {
	list, err := h.svc.ListBalanceSources(r.Context())
	if err != nil {
		h.fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *Handler) balanceSummaries(w http.ResponseWriter, r *http.Request) {
	list, err := h.svc.BalanceSummaries(r.Context())
	if err != nil {
		h.fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *Handler) listTransactions(w http.ResponseWriter, r *http.Request) {
	list, err := h.svc.ListTransactions(r.Context(), 5)
	if err != nil {
		h.fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *Handler) listTransactionsPaged(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	var fromPtr, toPtr *time.Time
	loc := time.Now().Location()
	if s := strings.TrimSpace(q.Get("from")); s != "" {
		parsed, err := time.ParseInLocation("2006-01-02", s, loc)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "format tanggal mulai harus YYYY-MM-DD")
			return
		}
		fromPtr = &parsed
	}
	if s := strings.TrimSpace(q.Get("to")); s != "" {
		parsed, err := time.ParseInLocation("2006-01-02", s, loc)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "format tanggal akhir harus YYYY-MM-DD")
			return
		}
		end := parsed.Add(24 * time.Hour)
		toPtr = &end
	}
	if fromPtr != nil && toPtr != nil && !toPtr.After(*fromPtr) {
		writeErr(w, http.StatusBadRequest, "rentang tanggal tidak valid")
		return
	}

	page := 1
	if s := strings.TrimSpace(q.Get("page")); s != "" {
		n, err := strconv.Atoi(s)
		if err != nil || n < 1 {
			writeErr(w, http.StatusBadRequest, "halaman tidak valid")
			return
		}
		page = n
	}

	limit := 20
	if s := strings.TrimSpace(q.Get("limit")); s != "" {
		n, err := strconv.Atoi(s)
		if err != nil || n < 1 || n > 200 {
			writeErr(w, http.StatusBadRequest, "batas data harus antara 1 sampai 200")
			return
		}
		limit = n
	}

	search := strings.TrimSpace(q.Get("q"))
	res, err := h.svc.ListTransactionsPaginated(r.Context(), fromPtr, toPtr, search, page, limit)
	if err != nil {
		h.fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, res)
}

func (h *Handler) listTransactionGroup(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	list, err := h.svc.ListTransactionGroup(r.Context(), id)
	if err != nil {
		writeErr(w, http.StatusNotFound, "transaksi tidak ditemukan")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *Handler) transactionSaleContext(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	ctx, err := h.svc.TransactionSaleContext(r.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeErr(w, http.StatusNotFound, "transaksi tidak ditemukan")
			return
		}
		h.fail(w, err)
		return
	}
	writeJSON(w, http.StatusOK, ctx)
}

type correctionRequestBody struct {
	Type   string `json:"type"`
	Reason string `json:"reason"`
	Amount string `json:"amount"`
}

func (h *Handler) requestTransactionCorrection(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body correctionRequestBody
	if err := jsonNewDecoder(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	var amountPtr *decimal.Decimal
	if s := strings.TrimSpace(body.Amount); s != "" {
		amt, err := decimal.NewFromString(s)
		if err != nil {
			writeErr(w, http.StatusBadRequest, "nominal refund tidak valid")
			return
		}
		amountPtr = &amt
	}
	if err := h.svc.RequestTransactionCorrection(r.Context(), id, body.Type, amountPtr, body.Reason); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type createTransactionBody struct {
	BalanceSourceID string `json:"balanceSourceId"`
	ModalSourceID   string `json:"modalSourceId"`
	InflowSourceID  string `json:"inflowSourceId"`
	Direction       string `json:"direction"`
	ProductType     string `json:"productType"`
	Amount          string `json:"amount"`
	Fee             string `json:"fee"`
	ExternalRef     string `json:"externalRef"`
	Note            string `json:"note"`
	IsExpense       bool   `json:"isExpense"`
}

func (h *Handler) createTransaction(w http.ResponseWriter, r *http.Request) {
	var body createTransactionBody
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
			writeErr(w, http.StatusBadRequest, "biaya admin tidak valid")
			return
		}
	}
	balanceID := body.BalanceSourceID
	if body.InflowSourceID != "" {
		balanceID = body.InflowSourceID
	}
	tx, err := h.svc.CreateTransaction(r.Context(), model.CreateTransactionInput{
		BalanceSourceID: balanceID,
		ModalSourceID:   body.ModalSourceID,
		InflowSourceID:  body.InflowSourceID,
		Direction:       body.Direction,
		ProductType:     body.ProductType,
		Amount:          amount,
		Fee:             fee,
		ExternalRef:     body.ExternalRef,
		Note:            body.Note,
		IsExpense:       body.IsExpense,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, tx)
}

func (h *Handler) fail(w http.ResponseWriter, err error) {
	h.log.Error("request failed", "err", err)
	writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
}
