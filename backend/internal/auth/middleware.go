package auth

import (
	"context"
	"net/http"

	"github.com/qora-book/qora-book/backend/internal/model"
)

type SessionLookup func(ctx context.Context, tokenHash string) (model.User, error)

func RequireAuth(lookup SessionLookup) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			c, err := r.Cookie(SessionCookieName)
			if err != nil || c.Value == "" {
				writeUnauthorized(w)
				return
			}
			u, err := lookup(r.Context(), HashToken(c.Value))
			if err != nil {
				writeUnauthorized(w)
				return
			}
			if !u.IsActive {
				writeUnauthorized(w)
				return
			}
			next.ServeHTTP(w, r.WithContext(WithUser(r.Context(), u)))
		})
	}
}

func RequireAdmin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		u, ok := UserFromContext(r.Context())
		if !ok || u.Role != "admin" {
			writeForbidden(w)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func RequireSuperAdmin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		u, ok := UserFromContext(r.Context())
		if !ok || u.Role != "super_admin" {
			writeForbidden(w)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func RequireActiveSubscription(check func(context.Context, string) (bool, error)) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			switch r.Method {
			case http.MethodGet, http.MethodHead, http.MethodOptions:
				next.ServeHTTP(w, r)
				return
			}
			u, ok := UserFromContext(r.Context())
			if !ok || u.Role == "super_admin" {
				next.ServeHTTP(w, r)
				return
			}
			if u.OrganizationID == "" {
				writeForbidden(w)
				return
			}
			blocked, err := check(r.Context(), u.OrganizationID)
			if err != nil {
				writeErrSubscription(w)
				return
			}
			if blocked {
				writeErrSubscription(w)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func writeErrSubscription(w http.ResponseWriter) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusPaymentRequired)
	_, _ = w.Write([]byte(`{"message":"Paket berlangganan kedaluwarsa — perpanjang di Paket & tagihan"}`))
}

func RequireTenantUser(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		u, ok := UserFromContext(r.Context())
		if !ok || u.Role == "super_admin" {
			writeForbidden(w)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeUnauthorized(w http.ResponseWriter) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusUnauthorized)
	_, _ = w.Write([]byte(`{"message":"Anda harus masuk terlebih dahulu"}`))
}

func writeForbidden(w http.ResponseWriter) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusForbidden)
	_, _ = w.Write([]byte(`{"message":"Akses ditolak"}`))
}