package realtime

import (
	"testing"
	"time"
)

func TestHubPublishTransactionScopedByBranch(t *testing.T) {
	hub := NewHub()
	chB1, cancelB1 := hub.Subscribe("u1", "b1")
	defer cancelB1()
	chB2, cancelB2 := hub.Subscribe("u2", "b2")
	defer cancelB2()

	hub.PublishTransaction("b1", "created")

	select {
	case ev := <-chB1:
		if ev.Name != "transactions" {
			t.Fatalf("expected transactions event, got %q", ev.Name)
		}
	case <-time.After(time.Second):
		t.Fatal("timed out waiting for b1 event")
	}

	select {
	case ev := <-chB2:
		t.Fatalf("unexpected event for b2: %+v", ev)
	case <-time.After(20 * time.Millisecond):
	}
}

func TestHubPublishNotificationsScopedByUser(t *testing.T) {
	hub := NewHub()
	chU1, cancelU1 := hub.Subscribe("u1", "b1")
	defer cancelU1()
	chU2, cancelU2 := hub.Subscribe("u2", "b1")
	defer cancelU2()

	hub.PublishNotifications("u1", "u1")

	select {
	case ev := <-chU1:
		if ev.Name != "notifications" {
			t.Fatalf("expected notifications event, got %q", ev.Name)
		}
	case <-time.After(time.Second):
		t.Fatal("timed out waiting for u1 notification")
	}

	select {
	case ev := <-chU2:
		t.Fatalf("unexpected notification for u2: %+v", ev)
	case <-time.After(20 * time.Millisecond):
	}
}
