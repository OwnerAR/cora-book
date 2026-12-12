package handler

import (
	"net/http"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/service"
)

type AssistantHandlers struct {
	assistant *service.AssistantService
}

func (h *AssistantHandlers) status(w http.ResponseWriter, r *http.Request) {
	st, err := h.assistant.Status(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, st)
}

func (h *AssistantHandlers) chat(w http.ResponseWriter, r *http.Request) {
	var body model.AssistantChatRequest
	if err := jsonNewDecoder(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	u, ok := auth.UserFromContext(r.Context())
	if !ok {
		writeErr(w, http.StatusUnauthorized, "silakan masuk kembali")
		return
	}

	stream := r.URL.Query().Get("stream") == "1" || r.Header.Get("Accept") == "text/event-stream"
	if !stream {
		reply, err := h.assistant.Chat(r.Context(), u.ID, body)
		if err != nil {
			h.writeAssistantErr(w, err)
			return
		}
		writeJSON(w, http.StatusOK, model.AssistantChatResponse{Reply: reply})
		return
	}

	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache, no-transform")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	if err := h.assistant.ChatStream(r.Context(), u.ID, body, w); err != nil {
		service.WriteAssistantSSEError(w, err.Error())
	}
}

func (h *AssistantHandlers) writeAssistantErr(w http.ResponseWriter, err error) {
	msg := err.Error()
	if msg == "Asisten belum diaktifkan" {
		writeErr(w, http.StatusForbidden, msg)
		return
	}
	writeErr(w, http.StatusBadRequest, msg)
}

func (h *AdminHandler) getAssistant(w http.ResponseWriter, r *http.Request) {
	s, err := h.admin.GetAssistantPublic(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "terjadi kesalahan pada server")
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *AdminHandler) putAssistant(w http.ResponseWriter, r *http.Request) {
	var body model.AssistantSettings
	if err := jsonNewDecoder(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "format data tidak valid")
		return
	}
	if err := h.admin.SaveAssistant(r.Context(), body); err != nil {
		writeErr(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}