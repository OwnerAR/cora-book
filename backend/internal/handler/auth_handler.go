package handler

import (
	"encoding/json"
	"net/http"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/config"
	"github.com/qora-book/qora-book/backend/internal/service"
)

type AuthHandler struct {
	authSvc *service.AuthService
	cfg     config.Config
}

func NewAuthHandler(authSvc *service.AuthService, cfg config.Config) *AuthHandler {
	return &AuthHandler{authSvc: authSvc, cfg: cfg}
}

func (h *AuthHandler) MountPublic(r chiRouter) {
	r.Get("/config", h.config)
	r.Post("/bootstrap", h.bootstrap)
	r.Post("/login", h.login)
	r.Post("/verify-otp", h.verifyOTP)
	r.Post("/register", h.register)
	r.Get("/invitation", h.previewInvitation)
	r.Post("/invitation/accept", h.acceptInvitation)
	r.Post("/logout", h.logout)
	r.Get("/me", h.me)
}

type chiRouter interface {
	Get(pattern string, h http.HandlerFunc)
	Post(pattern string, h http.HandlerFunc)
	Patch(pattern string, h http.HandlerFunc)
}

func (h *AuthHandler) config(w http.ResponseWriter, r *http.Request) {
	c, err := h.authSvc.AuthConfig(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, c)
}

type bootstrapBody struct {
	BootstrapToken string `json:"bootstrapToken"`
	Nama           string `json:"nama"`
	Email          string `json:"email"`
	NomorHp        string `json:"nomorHp"`
	Password       string `json:"password"`
}

func (h *AuthHandler) bootstrap(w http.ResponseWriter, r *http.Request) {
	var body bootstrapBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	u, err := h.authSvc.Bootstrap(r.Context(), body.BootstrapToken, body.Nama, body.Email, body.NomorHp, body.Password)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, u)
}

type loginBody struct {
	OrganizationSlug string `json:"organizationSlug"`
	Email            string `json:"email"`
	Password         string `json:"password"`
}

func (h *AuthHandler) login(w http.ResponseWriter, r *http.Request) {
	var body loginBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	result, raw, _, err := h.authSvc.Login(r.Context(), body.OrganizationSlug, body.Email, body.Password)
	if err != nil {
		writeErr(w, http.StatusUnauthorized, err.Error())
		return
	}
	if result.OtpRequired {
		writeJSON(w, http.StatusOK, result)
		return
	}
	maxAge := int(h.cfg.SessionTTL.Seconds())
	auth.SetSessionCookie(w, raw, h.cfg.CookieSecure, h.cfg.CookieSameSite, maxAge)
	writeJSON(w, http.StatusOK, result)
}

type verifyOTPBody struct {
	OrganizationSlug string `json:"organizationSlug"`
	Email            string `json:"email"`
	Code             string `json:"code"`
}

func (h *AuthHandler) verifyOTP(w http.ResponseWriter, r *http.Request) {
	var body verifyOTPBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	raw, _, err := h.authSvc.VerifyOTP(r.Context(), body.OrganizationSlug, body.Email, body.Code)
	if err != nil {
		writeErr(w, http.StatusUnauthorized, err.Error())
		return
	}
	maxAge := int(h.cfg.SessionTTL.Seconds())
	auth.SetSessionCookie(w, raw, h.cfg.CookieSecure, h.cfg.CookieSameSite, maxAge)
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AuthHandler) logout(w http.ResponseWriter, r *http.Request) {
	c, _ := r.Cookie(auth.SessionCookieName)
	if c != nil {
		_ = h.authSvc.Logout(r.Context(), c.Value)
	}
	auth.ClearSessionCookie(w, h.cfg.CookieSecure, h.cfg.CookieSameSite)
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type registerBody struct {
	BusinessName string `json:"businessName"`
	BranchName   string `json:"branchName"`
	OwnerName    string `json:"ownerName"`
	Email        string `json:"email"`
	NomorHp      string `json:"nomorHp"`
	Password     string `json:"password"`
}

func (h *AuthHandler) register(w http.ResponseWriter, r *http.Request) {
	var body registerBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	_, raw, _, err := h.authSvc.Register(r.Context(), body.BusinessName, body.BranchName, body.OwnerName, body.Email, body.NomorHp, body.Password)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	maxAge := int(h.cfg.SessionTTL.Seconds())
	auth.SetSessionCookie(w, raw, h.cfg.CookieSecure, h.cfg.CookieSameSite, maxAge)
	writeJSON(w, http.StatusCreated, map[string]bool{"ok": true})
}

func (h *AuthHandler) previewInvitation(w http.ResponseWriter, r *http.Request) {
	token := r.URL.Query().Get("token")
	prev, err := h.authSvc.PreviewInvitation(r.Context(), token)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, prev)
}

type acceptInvitationBody struct {
	Token    string `json:"token"`
	Name     string `json:"name"`
	NomorHp  string `json:"nomorHp"`
	Password string `json:"password"`
}

func (h *AuthHandler) acceptInvitation(w http.ResponseWriter, r *http.Request) {
	var body acceptInvitationBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	raw, _, err := h.authSvc.AcceptInvitation(r.Context(), body.Token, body.Name, body.NomorHp, body.Password)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	maxAge := int(h.cfg.SessionTTL.Seconds())
	auth.SetSessionCookie(w, raw, h.cfg.CookieSecure, h.cfg.CookieSameSite, maxAge)
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AuthHandler) me(w http.ResponseWriter, r *http.Request) {
	c, err := r.Cookie(auth.SessionCookieName)
	if err != nil || c.Value == "" {
		writeErr(w, http.StatusUnauthorized, "Anda harus masuk terlebih dahulu")
		return
	}
	u, err := h.authSvc.Me(r.Context(), c.Value)
	if err != nil {
		writeErr(w, http.StatusUnauthorized, "Anda harus masuk terlebih dahulu")
		return
	}
	writeJSON(w, http.StatusOK, u)
}

type activeCabangBody struct {
	CabangID string `json:"cabangId"`
}

func (h *AuthHandler) PatchActiveCabang(w http.ResponseWriter, r *http.Request) {
	c, err := r.Cookie(auth.SessionCookieName)
	if err != nil || c.Value == "" {
		writeErr(w, http.StatusUnauthorized, "Anda harus masuk terlebih dahulu")
		return
	}
	var body activeCabangBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	u, err := h.authSvc.SetActiveCabang(r.Context(), c.Value, body.CabangID)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, u)
}

type patchMeBody struct {
	CurrentPassword string `json:"currentPassword"`
	Email           string `json:"email"`
	NewPassword     string `json:"newPassword"`
}

func (h *AuthHandler) PatchMe(w http.ResponseWriter, r *http.Request) {
	u, ok := auth.UserFromContext(r.Context())
	if !ok {
		writeErr(w, http.StatusUnauthorized, "Anda harus masuk terlebih dahulu")
		return
	}
	var body patchMeBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	updated, err := h.authSvc.UpdateProfile(r.Context(), u.ID, body.CurrentPassword, body.Email, body.NewPassword)
	if err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, updated)
}