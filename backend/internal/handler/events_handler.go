package handler

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
)

func (h *Handler) streamEvents(w http.ResponseWriter, r *http.Request) {
	user, ok := auth.UserFromContext(r.Context())
	if !ok {
		writeErr(w, http.StatusUnauthorized, "Anda harus masuk terlebih dahulu")
		return
	}
	if h.hub == nil {
		writeErr(w, http.StatusServiceUnavailable, "streaming belum tersedia")
		return
	}
	flusher, ok := w.(http.Flusher)
	if !ok {
		writeErr(w, http.StatusInternalServerError, "streaming tidak didukung")
		return
	}

	ch, cancel := h.hub.Subscribe(user.ID, user.CabangID)
	defer cancel()

	unread, err := h.svc.UnreadNotificationCount(r.Context())
	if err != nil {
		unread = 0
	}

	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache, no-transform")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	if err := writeSSEUnreadEvent(w, "ready", unread); err != nil {
		return
	}
	flusher.Flush()

	keepalive := time.NewTicker(25 * time.Second)
	defer keepalive.Stop()

	for {
		select {
		case <-r.Context().Done():
			return
		case ev, open := <-ch:
			if !open {
				return
			}
			if ev.Name == "notifications" {
				count, err := h.svc.UnreadNotificationCount(r.Context())
				if err != nil {
					continue
				}
				if err := writeSSEUnreadEvent(w, "notifications", count); err != nil {
					return
				}
				flusher.Flush()
				continue
			}
			if _, err := fmt.Fprintf(w, "event: %s\ndata: %s\n\n", ev.Name, ev.Data); err != nil {
				return
			}
			flusher.Flush()
		case <-keepalive.C:
			if _, err := fmt.Fprint(w, ": keepalive\n\n"); err != nil {
				return
			}
			flusher.Flush()
		}
	}
}

func writeSSEUnreadEvent(w http.ResponseWriter, eventName string, unreadCount int) error {
	raw, err := json.Marshal(struct {
		UnreadCount int `json:"unreadCount"`
	}{UnreadCount: unreadCount})
	if err != nil {
		return err
	}
	_, err = fmt.Fprintf(w, "event: %s\ndata: %s\n\n", eventName, raw)
	return err
}
