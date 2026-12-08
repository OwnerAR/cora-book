package auth

import (
	"context"
	"net/http"

	"github.com/qora-book/qora-book/backend/internal/model"
)

type ctxKey int

const userKey ctxKey = 1

func WithUser(ctx context.Context, u model.User) context.Context {
	return context.WithValue(ctx, userKey, u)
}

func UserFromContext(ctx context.Context) (model.User, bool) {
	u, ok := ctx.Value(userKey).(model.User)
	return u, ok
}

const SessionCookieName = "qora_session"

func SetSessionCookie(w http.ResponseWriter, token string, secure bool, sameSite http.SameSite, maxAge int) {
	if sameSite == http.SameSiteNoneMode && !secure {
		secure = true
	}
	http.SetCookie(w, &http.Cookie{
		Name:     SessionCookieName,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: sameSite,
		Secure:   secure,
		MaxAge:   maxAge,
	})
}

func ClearSessionCookie(w http.ResponseWriter, secure bool, sameSite http.SameSite) {
	if sameSite == http.SameSiteNoneMode && !secure {
		secure = true
	}
	http.SetCookie(w, &http.Cookie{
		Name:     SessionCookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		SameSite: sameSite,
		Secure:   secure,
		MaxAge:   -1,
	})
}