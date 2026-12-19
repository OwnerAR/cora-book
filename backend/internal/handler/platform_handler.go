package handler

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/service"
)

type PlatformHandler struct {
	platform *service.PlatformService
}

func NewPlatformHandler(platform *service.PlatformService) *PlatformHandler {
	return &PlatformHandler{platform: platform}
}

func (h *PlatformHandler) MountPublic(r chi.Router) {
	r.Post("/bootstrap", h.bootstrap)
}

func (h *PlatformHandler) Mount(r chi.Router) {
	r.Get("/organizations", h.listOrganizations)
	r.Patch("/organizations/{id}", h.patchOrganization)
	r.Get("/plans", h.listPlans)
	r.Put("/plans/{id}", h.putPlan)
	r.Post("/plans", h.postPlan)
	r.Get("/invoices", h.listInvoices)
	r.Get("/settings/registration", h.getRegistration)
	r.Put("/settings/registration", h.putRegistration)
	r.Get("/settings/billing", h.getBilling)
	r.Put("/settings/billing", h.putBilling)
	r.Get("/settings/smtp", h.getSMTP)
	r.Put("/settings/smtp", h.putSMTP)
	r.Post("/settings/smtp/test", h.testSMTP)
	r.Get("/settings/assistant", h.getAssistant)
	r.Put("/settings/assistant", h.putAssistant)
	r.Get("/settings/firebase", h.getFirebase)
	r.Put("/settings/firebase", h.putFirebase)
}

func (h *PlatformHandler) bootstrap(w http.ResponseWriter, r *http.Request) {
	var body struct {
		BootstrapToken string `json:"bootstrapToken"`
		Nama           string `json:"nama"`
		Email          string `json:"email"`
		NomorHp        string `json:"nomorHp"`
		Password       string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	u, err := h.platform.BootstrapSuperAdmin(r.Context(), body.BootstrapToken, body.Nama, body.Email, body.NomorHp, body.Password)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, u)
}

func (h *PlatformHandler) listOrganizations(w http.ResponseWriter, r *http.Request) {
	list, err := h.platform.ListOrganizations(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *PlatformHandler) patchOrganization(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body model.PatchOrganizationInput
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.platform.PatchOrganization(r.Context(), id, body); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *PlatformHandler) listPlans(w http.ResponseWriter, r *http.Request) {
	list, err := h.platform.ListPlans(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *PlatformHandler) postPlan(w http.ResponseWriter, r *http.Request) {
	var body model.BillingPlanInput
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	p, err := h.platform.SavePlan(r.Context(), "", body)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, p)
}

func (h *PlatformHandler) putPlan(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var body model.BillingPlanInput
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	p, err := h.platform.SavePlan(r.Context(), id, body)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, p)
}

func (h *PlatformHandler) listInvoices(w http.ResponseWriter, r *http.Request) {
	list, err := h.platform.ListInvoices(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *PlatformHandler) getRegistration(w http.ResponseWriter, r *http.Request) {
	s, err := h.platform.GetRegistrationSettings(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *PlatformHandler) putRegistration(w http.ResponseWriter, r *http.Request) {
	var body model.PlatformRegistrationSettings
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.platform.SaveRegistrationSettings(r.Context(), body); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *PlatformHandler) getBilling(w http.ResponseWriter, r *http.Request) {
	s, err := h.platform.GetBillingSettings(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *PlatformHandler) putBilling(w http.ResponseWriter, r *http.Request) {
	var body struct {
		ClientKey    string `json:"clientKey"`
		ServerKey    string `json:"serverKey"`
		IsProduction bool   `json:"isProduction"`
		GraceDays    int    `json:"graceDays"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.platform.SaveBillingSettings(r.Context(), body.ClientKey, body.ServerKey, body.IsProduction, body.GraceDays); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *PlatformHandler) getSMTP(w http.ResponseWriter, r *http.Request) {
	s, err := h.platform.GetSMTPPublic(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *PlatformHandler) putSMTP(w http.ResponseWriter, r *http.Request) {
	var body model.SMTPSettings
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.platform.SaveSMTP(r.Context(), body); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *PlatformHandler) testSMTP(w http.ResponseWriter, r *http.Request) {
	var body struct {
		ToEmail string `json:"toEmail"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.platform.TestSMTP(r.Context(), body.ToEmail); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *PlatformHandler) getAssistant(w http.ResponseWriter, r *http.Request) {
	s, err := h.platform.GetAssistantPublic(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *PlatformHandler) putAssistant(w http.ResponseWriter, r *http.Request) {
	var body model.AssistantSettings
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.platform.SaveAssistant(r.Context(), body); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *PlatformHandler) getFirebase(w http.ResponseWriter, r *http.Request) {
	s, err := h.platform.GetFirebaseSettings(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *PlatformHandler) putFirebase(w http.ResponseWriter, r *http.Request) {
	var body model.PlatformFirebaseSettingsInput
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.platform.SaveFirebaseSettings(r.Context(), body); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}