package handler

import (
	"bufio"
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/realtime"
	"github.com/qora-book/qora-book/backend/internal/service"
	"github.com/shopspring/decimal"
)

type sseUnreadRepo struct {
	handlerTestRepo
	unread atomic.Int64
}

func (r *sseUnreadRepo) UnreadNotificationCount(context.Context, string) (int, error) {
	return int(r.unread.Load()), nil
}

func (r *sseUnreadRepo) LakupandaiTarikTunai(context.Context, string, string, string, string, decimal.Decimal, decimal.Decimal, decimal.Decimal, string, string) (model.Transaction, error) {
	return model.Transaction{}, nil
}

func (r *sseUnreadRepo) ProfitLossReport(context.Context, string, time.Time, time.Time) (model.ProfitLossReport, error) {
	return model.ProfitLossReport{}, nil
}

func (r *sseUnreadRepo) ProfitLossReportByOrg(context.Context, string, time.Time, time.Time) (model.ProfitLossReport, error) {
	return model.ProfitLossReport{}, nil
}

func TestStreamEventsEmitsReadyAndLiveEvents(t *testing.T) {
	hub := realtime.NewHub()
	repo := &sseUnreadRepo{}
	repo.unread.Store(2)
	h := &Handler{
		svc: service.New(repo),
		hub: hub,
	}

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		r = r.WithContext(auth.WithUser(r.Context(), model.User{
			ID:       "user-1",
			CabangID: "branch-1",
			Role:     "admin",
		}))
		h.streamEvents(w, r)
	}))
	defer srv.Close()

	clientReq, err := http.NewRequestWithContext(ctx, http.MethodGet, srv.URL, nil)
	if err != nil {
		t.Fatal(err)
	}
	resp, err := srv.Client().Do(clientReq)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()

	if ct := resp.Header.Get("Content-Type"); !strings.HasPrefix(ct, "text/event-stream") {
		t.Fatalf("unexpected content-type: %q", ct)
	}

	reader := bufio.NewReader(resp.Body)
	readLines := func(n int) string {
		var sb strings.Builder
		for i := 0; i < n; i++ {
			line, err := reader.ReadString('\n')
			if err != nil {
				t.Fatalf("read line %d: %v", i, err)
			}
			sb.WriteString(line)
		}
		return sb.String()
	}

	readyChunk := readLines(3)
	if !strings.Contains(readyChunk, "event: ready") || !strings.Contains(readyChunk, `"unreadCount":2`) {
		t.Fatalf("unexpected ready chunk: %q", readyChunk)
	}

	repo.unread.Store(3)
	hub.PublishNotifications("user-1")
	notifChunk := readLines(3)
	if !strings.Contains(notifChunk, "event: notifications") || !strings.Contains(notifChunk, `"unreadCount":3`) {
		t.Fatalf("unexpected notifications chunk: %q", notifChunk)
	}

	hub.PublishTransaction("branch-1", "created")
	txChunk := readLines(3)
	if !strings.Contains(txChunk, "event: transactions") || !strings.Contains(txChunk, `"branchId":"branch-1"`) {
		t.Fatalf("unexpected transactions chunk: %q", txChunk)
	}
}
