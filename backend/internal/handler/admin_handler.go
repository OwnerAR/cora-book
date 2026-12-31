package handler

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/reportdate"
	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type AdminHandler struct {
	admin *service.AdminService
	book  *service.Service
}

func NewAdminHandler(admin *service.AdminService, book *service.Service) *AdminHandler {
	return &AdminHandler{admin: admin, book: book}
}

func (h *AdminHandler) Mount(r chi.Router) {
	r.Get("/balance-sources", h.listBalanceSourcesAdmin)
	r.Post("/balance-sources", h.createBalanceSource)
	r.Patch("/balance-sources/{id}", h.patchBalanceSource)
	r.Delete("/balance-sources/{id}", h.deleteBalanceSource)
	r.Patch("/balance-sources/{id}/opening-balance", h.patchOpeningBalance)
	r.Post("/balance-sources/{id}/set-balance", h.setTargetBalance)
	r.Get("/reports/daily", h.dailyReport)
	r.Get("/reports/transactions", h.reportTransactions)
	r.Get("/reports/summary", h.reportSummary)
	r.Get("/reports/summary-by-branch", h.reportSummaryByBranch)
	r.Get("/reports/profit-loss", h.profitLossReport)
	r.Get("/branches", h.listBranches)
	r.Post("/branches", h.createBranch)
	r.Patch("/branches/{id}", h.patchBranch)
	r.Delete("/branches/{id}", h.deleteBranch)
	r.Get("/users", h.listUsers)
	r.Post("/users", h.createUser)
	r.Patch("/users/{id}", h.updateUser)
	r.Get("/organization", h.getOrganization)
	r.Patch("/organization", h.patchOrganization)
	r.Get("/settings/general", h.getGeneralSettings)
	r.Put("/settings/general", h.putGeneralSettings)
	r.Get("/settings/security", h.getSecurity)
	r.Patch("/settings/security", h.patchSecurity)
	r.Get("/settings/smtp", h.getSMTP)
	r.Put("/settings/smtp", h.putSMTP)
	r.Post("/settings/smtp/test", h.testSMTP)
	r.Get("/settings/assistant", h.getAssistant)
	r.Put("/settings/assistant", h.putAssistant)
	r.Get("/fee-recommendations", h.listFeeRecommendations)
	r.Post("/fee-recommendations", h.createFeeRecommendation)
	r.Patch("/fee-recommendations/{id}", h.patchFeeRecommendation)
	r.Delete("/fee-recommendations/{id}", h.deleteFeeRecommendation)
	r.Patch("/consignment/stock/{id}", h.patchConsignmentStock)
	r.Delete("/consignment/stock/{id}", h.deleteConsignmentStock)
	r.Get("/branch-loans", h.listBranchLoans)
	r.Post("/branch-loans", h.createBranchLoan)
	r.Post("/branch-loans/{id}/settle", h.settleBranchLoan)
	r.Post("/transactions/{id}/void", h.voidTransaction)
	r.Post("/transactions/{id}/refund", h.refundTransaction)
	r.Get("/reconciliation/overview", h.reconciliationOverview)
	r.Get("/reconciliation", h.reconciliationBranch)
	r.Put("/reconciliation/stated", h.putReconciliationStated)
	r.Get("/reconciliation/stock-overview", h.stockOpnameOverview)
	r.Get("/reconciliation/stock", h.stockOpnameBranch)
	r.Put("/reconciliation/stock-stated", h.putStockOpnameStated)
	r.Post("/inventory/stock/set-qty", h.setTargetStockQty)
	r.Post("/invitations", h.createInvitation)
}

func (h *AdminHandler) reconciliationOverview(w http.ResponseWriter, r *http.Request) {
	list, err := h.book.ReconciliationOverview(r.Context(), r.URL.Query().Get("asOf"))
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *AdminHandler) reconciliationBranch(w http.ResponseWriter, r *http.Request) {
	list, err := h.book.ReconciliationBranch(r.Context(), r.URL.Query().Get("branchId"), r.URL.Query().Get("asOf"))
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type putReconciliationStatedBody struct {
	AsOf     string                               `json:"asOf"`
	BranchID string                               `json:"branchId"`
	Entries  []model.ReconciliationStatedEntry    `json:"entries"`
}

func (h *AdminHandler) putReconciliationStated(w http.ResponseWriter, r *http.Request) {
	var body putReconciliationStatedBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.book.SaveReconciliationStated(r.Context(), body.BranchID, body.AsOf, body.Entries); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AdminHandler) stockOpnameOverview(w http.ResponseWriter, r *http.Request) {
	list, err := h.book.StockOpnameOverview(r.Context(), r.URL.Query().Get("asOf"))
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *AdminHandler) stockOpnameBranch(w http.ResponseWriter, r *http.Request) {
	list, err := h.book.StockOpnameBranch(r.Context(), r.URL.Query().Get("branchId"), r.URL.Query().Get("asOf"))
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type putStockOpnameStatedBody struct {
	AsOf     string                          `json:"asOf"`
	BranchID string                          `json:"branchId"`
	Entries  []model.StockOpnameStatedEntry  `json:"entries"`
}

func (h *AdminHandler) putStockOpnameStated(w http.ResponseWriter, r *http.Request) {
	var body putStockOpnameStatedBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.book.SaveStockOpnameStated(r.Context(), body.BranchID, body.AsOf, body.Entries); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type setTargetStockQtyBody struct {
	BranchID  string `json:"branchId"`
	VariantID string `json:"variantId"`
	TargetQty int    `json:"targetQty"`
	Note      string `json:"note"`
}

func (h *AdminHandler) setTargetStockQty(w http.ResponseWriter, r *http.Request) {
	var body setTargetStockQtyBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if body.VariantID == "" {
		writeErr(w, http.StatusBadRequest, "varian wajib")
		return
	}
	if err := h.book.SetTargetStockQty(r.Context(), body.BranchID, body.VariantID, body.TargetQty, body.Note); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type createInvitationBody struct {
	Email     string   `json:"email"`
	Role      string   `json:"role"`
	BranchIds []string `json:"branchIds"`
}

func (h *AdminHandler) createInvitation(w http.ResponseWriter, r *http.Request) {
	var body createInvitationBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	token, err := h.admin.CreateInvitation(r.Context(), body.Email, body.Role, body.BranchIds)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]string{"inviteToken": token})
}

type patchConsignmentStockBody struct {
	Qty  int    `json:"qty"`
	Note string `json:"note"`
}

func (h *AdminHandler) patchConsignmentStock(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body patchConsignmentStockBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	s, err := h.book.PatchConsignmentStock(r.Context(), id, body.Qty, body.Note)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *AdminHandler) deleteConsignmentStock(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.book.DeleteConsignmentStock(r.Context(), id); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AdminHandler) listBranches(w http.ResponseWriter, r *http.Request) {
	list, err := h.admin.ListBranches(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type branchBody struct {
	Name string `json:"name"`
}

func (h *AdminHandler) createBranch(w http.ResponseWriter, r *http.Request) {
	var body branchBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	b, err := h.admin.CreateBranch(r.Context(), body.Name)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, b)
}

func (h *AdminHandler) patchBranch(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body branchBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	b, err := h.admin.UpdateBranch(r.Context(), id, body.Name)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, b)
}

func (h *AdminHandler) deleteBranch(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.admin.DeleteBranch(r.Context(), id); err != nil {
		msg := err.Error()
		if msg == "cabang tidak ditemukan" {
			writeErr(w, http.StatusNotFound, msg)
			return
		}
		writeErr(w, http.StatusBadRequest, msg)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AdminHandler) listUsers(w http.ResponseWriter, r *http.Request) {
	list, err := h.admin.ListUsers(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type createUserBody struct {
	Nama      string   `json:"nama"`
	Email     string   `json:"email"`
	NomorHp   string   `json:"nomorHp"`
	Password  string   `json:"password"`
	Role      string   `json:"role"`
	CabangID  string   `json:"cabangId"`
	CabangIDs []string `json:"cabangIds"`
}

func (h *AdminHandler) createUser(w http.ResponseWriter, r *http.Request) {
	var body createUserBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	u, err := h.admin.CreateUser(r.Context(), service.CreateUserInput{
		Name: body.Nama, Email: body.Email, Phone: body.NomorHp,
		Role: body.Role, CabangID: body.CabangID, CabangIDs: body.CabangIDs,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, u)
}

type updateUserBody struct {
	Nama      string   `json:"nama"`
	NomorHp   string   `json:"nomorHp"`
	Role      string   `json:"role"`
	CabangID  string   `json:"cabangId"`
	CabangIDs []string `json:"cabangIds"`
	IsActive  *bool    `json:"isActive"`
	Password  string   `json:"password"`
}

func (h *AdminHandler) updateUser(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body updateUserBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.admin.UpdateUser(r.Context(), id, service.UpdateUserInput{
		Name: body.Nama, Phone: body.NomorHp, Role: body.Role,
		CabangID: body.CabangID, CabangIDs: body.CabangIDs, IsActive: body.IsActive, Password: body.Password,
	}); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AdminHandler) getOrganization(w http.ResponseWriter, r *http.Request) {
	p, err := h.admin.GetOrganization(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, p)
}

func (h *AdminHandler) patchOrganization(w http.ResponseWriter, r *http.Request) {
	var body model.PatchOrganizationProfileInput
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	p, err := h.admin.UpdateOrganizationProfile(r.Context(), body)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, p)
}

func (h *AdminHandler) getGeneralSettings(w http.ResponseWriter, r *http.Request) {
	s, err := h.admin.GetGeneralSettings(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *AdminHandler) putGeneralSettings(w http.ResponseWriter, r *http.Request) {
	var body model.GeneralSettings
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.admin.SaveGeneralSettings(r.Context(), body); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AdminHandler) getSecurity(w http.ResponseWriter, r *http.Request) {
	s, err := h.admin.GetSecurity(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

type securityBody struct {
	EmailOtpRequired bool `json:"emailOtpRequired"`
}

func (h *AdminHandler) patchSecurity(w http.ResponseWriter, r *http.Request) {
	var body securityBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.admin.SetEmailOtpRequired(r.Context(), body.EmailOtpRequired); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, model.SecuritySettings{EmailOtpRequired: body.EmailOtpRequired})
}

func (h *AdminHandler) getSMTP(w http.ResponseWriter, r *http.Request) {
	s, err := h.admin.GetSMTPPublic(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *AdminHandler) putSMTP(w http.ResponseWriter, r *http.Request) {
	var body model.SMTPSettings
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.admin.SaveSMTP(r.Context(), body); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type smtpTestBody struct {
	ToEmail string `json:"toEmail"`
}

func (h *AdminHandler) testSMTP(w http.ResponseWriter, r *http.Request) {
	var body smtpTestBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.admin.TestSMTP(r.Context(), body.ToEmail); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AdminHandler) listBalanceSourcesAdmin(w http.ResponseWriter, r *http.Request) {
	list, err := h.book.ListBalanceSourcesAdmin(r.Context(), r.URL.Query().Get("branchId"))
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type balanceSourceBody struct {
	Name     string `json:"name"`
	Kind     string `json:"kind"`
	Provider string `json:"provider"`
}

func (h *AdminHandler) createBalanceSource(w http.ResponseWriter, r *http.Request) {
	var body balanceSourceBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	b, err := h.book.CreateBalanceSource(r.Context(), service.CreateBalanceSourceInput{
		Name: body.Name, Kind: body.Kind, Provider: body.Provider,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, b)
}

func (h *AdminHandler) patchBalanceSource(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body balanceSourceBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	b, err := h.book.UpdateBalanceSource(r.Context(), id, service.UpdateBalanceSourceInput{
		Name: body.Name, Provider: body.Provider,
	})
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, b)
}

func (h *AdminHandler) deleteBalanceSource(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.book.DeleteBalanceSource(r.Context(), id); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type openingBalanceBody struct {
	Amount string `json:"amount"`
}

func (h *AdminHandler) patchOpeningBalance(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body openingBalanceBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	amount, err := decimal.NewFromString(body.Amount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "nominal tidak valid")
		return
	}
	if err := h.book.SetOpeningBalance(r.Context(), id, amount); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type setBalanceBody struct {
	TargetBalance string `json:"targetBalance"`
	Note          string `json:"note"`
}

func (h *AdminHandler) setTargetBalance(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body setBalanceBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	target, err := decimal.NewFromString(body.TargetBalance)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "saldo target tidak valid")
		return
	}
	tx, err := h.book.SetTargetBalance(r.Context(), id, target, body.Note)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, tx)
}

func (h *AdminHandler) dailyReport(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	dayStr := r.URL.Query().Get("date")
	if dayStr == "" {
		tz, err := h.book.ReportTimezone(ctx)
		if err != nil {
			writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
			return
		}
		loc, err := reportdate.ResolveTimezone(tz)
		if err != nil {
			writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
			return
		}
		dayStr = time.Now().In(loc).Format("2006-01-02")
	} else if _, _, err := reportdate.CalendarDayBounds(dayStr, nil); err != nil {
		writeErr(w, http.StatusBadRequest, "format tanggal harus YYYY-MM-DD")
		return
	}
	report, err := h.book.DailyReport(ctx, dayStr)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, report)
}

func (h *AdminHandler) reportTransactions(w http.ResponseWriter, r *http.Request) {
	from, to, err := h.parseReportRange(r.Context(), r)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	includeVoided := r.URL.Query().Get("includeVoided") != "false"
	list, err := h.book.ReportTransactions(r.Context(), from, to, 5, includeVoided)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type voidTransactionBody struct {
	Reason string `json:"reason"`
}

func (h *AdminHandler) voidTransaction(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body voidTransactionBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	res, err := h.book.VoidTransaction(r.Context(), id, body.Reason)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, res)
}

type refundTransactionBody struct {
	Amount           string `json:"amount"`
	BalanceSourceID  string `json:"balanceSourceId"`
	Note             string `json:"note"`
	Reason           string `json:"reason"`
}

func (h *AdminHandler) refundTransaction(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body refundTransactionBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	amount, err := decimal.NewFromString(body.Amount)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "nominal tidak valid")
		return
	}
	res, err := h.book.RefundTransaction(r.Context(), id, amount, body.BalanceSourceID, body.Note, body.Reason)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, res)
}

func (h *AdminHandler) reportSummary(w http.ResponseWriter, r *http.Request) {
	from, to, err := h.parseReportRange(r.Context(), r)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	list, err := h.book.ReportSummary(r.Context(), from, to)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *AdminHandler) reportSummaryByBranch(w http.ResponseWriter, r *http.Request) {
	from, to, err := h.parseReportRange(r.Context(), r)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	list, err := h.book.ReportSummaryByBranch(r.Context(), from, to)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *AdminHandler) profitLossReport(w http.ResponseWriter, r *http.Request) {
	from, to, err := h.parseReportRange(r.Context(), r)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	report, err := h.book.ProfitLossReport(r.Context(), from, to)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, report)
}

func (h *AdminHandler) parseReportRange(ctx context.Context, r *http.Request) (time.Time, time.Time, error) {
	tz, err := h.book.ReportTimezone(ctx)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	loc, err := reportdate.ResolveTimezone(tz)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	now := time.Now().In(loc)
	fromStr := now.AddDate(0, 0, -6).Format("2006-01-02")
	toStr := now.Format("2006-01-02")
	if q := r.URL.Query().Get("from"); q != "" {
		fromStr = q
	}
	if q := r.URL.Query().Get("to"); q != "" {
		toStr = q
	}
	start, _, err := reportdate.CalendarDayBounds(fromStr, loc)
	if err != nil {
		return time.Time{}, time.Time{}, reportDateErr()
	}
	_, end, err := reportdate.CalendarDayBounds(toStr, loc)
	if err != nil {
		return time.Time{}, time.Time{}, reportDateErr()
	}
	if !end.After(start) {
		return start, end, reportDateErr()
	}
	return start, end, nil
}

type reportRangeError struct{}

func (reportRangeError) Error() string { return "rentang tanggal tidak valid" }

func reportDateErr() error { return reportRangeError{} }

func (h *AdminHandler) listFeeRecommendations(w http.ResponseWriter, r *http.Request) {
	list, err := h.admin.ListFeeRecommendations(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type feeRecommendationBody struct {
	ProductType    string `json:"productType"`
	AmountMin      string `json:"amountMin"`
	AmountMax      string `json:"amountMax"`
	RecommendedFee string `json:"recommendedFee"`
}

func parseFeeRecommendationBody(body feeRecommendationBody) (service.FeeRecommendationInput, error) {
	minAmt, err := decimal.NewFromString(body.AmountMin)
	if err != nil {
		return service.FeeRecommendationInput{}, reportRangeError{}
	}
	maxAmt, err := decimal.NewFromString(body.AmountMax)
	if err != nil {
		return service.FeeRecommendationInput{}, reportRangeError{}
	}
	fee, err := decimal.NewFromString(body.RecommendedFee)
	if err != nil {
		return service.FeeRecommendationInput{}, reportRangeError{}
	}
	return service.FeeRecommendationInput{
		ProductType: body.ProductType, AmountMin: minAmt, AmountMax: maxAmt, RecommendedFee: fee,
	}, nil
}

func (h *AdminHandler) createFeeRecommendation(w http.ResponseWriter, r *http.Request) {
	var body feeRecommendationBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	in, err := parseFeeRecommendationBody(body)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "nominal tidak valid")
		return
	}
	fr, err := h.admin.CreateFeeRecommendation(r.Context(), in)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, fr)
}

func (h *AdminHandler) patchFeeRecommendation(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body feeRecommendationBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	in, err := parseFeeRecommendationBody(body)
	if err != nil {
		writeErr(w, http.StatusBadRequest, "nominal tidak valid")
		return
	}
	fr, err := h.admin.UpdateFeeRecommendation(r.Context(), id, in)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, fr)
}

func (h *AdminHandler) deleteFeeRecommendation(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if err := h.admin.DeleteFeeRecommendation(r.Context(), id); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}