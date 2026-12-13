package realtime

import (
	"encoding/json"
	"sync"
)

type Event struct {
	Name string
	Data string
}

type subscriber struct {
	id       uint64
	userID   string
	branchID string
	ch       chan Event
}

type Hub struct {
	mu     sync.RWMutex
	nextID uint64
	subs   map[uint64]*subscriber
}

func NewHub() *Hub {
	return &Hub{
		subs: make(map[uint64]*subscriber),
	}
}

func (h *Hub) Subscribe(userID, branchID string) (<-chan Event, func()) {
	h.mu.Lock()
	h.nextID++
	id := h.nextID
	sub := &subscriber{
		id:       id,
		userID:   userID,
		branchID: branchID,
		ch:       make(chan Event, 16),
	}
	h.subs[id] = sub
	h.mu.Unlock()

	cancel := func() {
		h.mu.Lock()
		if existing, ok := h.subs[id]; ok {
			delete(h.subs, id)
			close(existing.ch)
		}
		h.mu.Unlock()
	}
	return sub.ch, cancel
}

func (h *Hub) PublishTransaction(branchID, action string) {
	if h == nil || branchID == "" {
		return
	}
	raw, err := json.Marshal(struct {
		BranchID string `json:"branchId"`
		Action   string `json:"action"`
	}{
		BranchID: branchID,
		Action:   action,
	})
	if err != nil {
		return
	}
	ev := Event{Name: "transactions", Data: string(raw)}

	h.mu.RLock()
	defer h.mu.RUnlock()
	for _, sub := range h.subs {
		if sub.branchID != branchID {
			continue
		}
		select {
		case sub.ch <- ev:
		default:
		}
	}
}

func (h *Hub) PublishNotifications(userIDs ...string) {
	if h == nil || len(userIDs) == 0 {
		return
	}
	targets := make(map[string]struct{}, len(userIDs))
	for _, id := range userIDs {
		if id != "" {
			targets[id] = struct{}{}
		}
	}
	if len(targets) == 0 {
		return
	}
	ev := Event{Name: "notifications", Data: "{}"}

	h.mu.RLock()
	defer h.mu.RUnlock()
	for _, sub := range h.subs {
		if _, ok := targets[sub.userID]; !ok {
			continue
		}
		select {
		case sub.ch <- ev:
		default:
		}
	}
}
