package service

import (
	"context"
	"testing"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
)

type notificationRepoFake struct {
	fakeRepo
	listedFor  string
	readFor    string
	readID     string
	readAllFor string
}

func (f *notificationRepoFake) ListNotifications(_ context.Context, userID string) (model.NotificationList, error) {
	f.listedFor = userID
	return model.NotificationList{Notifications: []model.Notification{}}, nil
}

func (f *notificationRepoFake) MarkNotificationRead(_ context.Context, userID, notificationID string) error {
	f.readFor = userID
	f.readID = notificationID
	return nil
}

func (f *notificationRepoFake) MarkAllNotificationsRead(_ context.Context, userID string) error {
	f.readAllFor = userID
	return nil
}

func TestNotificationOperationsAreScopedToAuthenticatedUser(t *testing.T) {
	repo := &notificationRepoFake{}
	svc := New(repo)
	ctx := auth.WithUser(context.Background(), model.User{ID: "account-1"})

	if _, err := svc.ListNotifications(ctx); err != nil {
		t.Fatal(err)
	}
	if err := svc.MarkNotificationRead(ctx, "notification-1"); err != nil {
		t.Fatal(err)
	}
	if err := svc.MarkAllNotificationsRead(ctx); err != nil {
		t.Fatal(err)
	}

	if repo.listedFor != "account-1" || repo.readFor != "account-1" ||
		repo.readID != "notification-1" || repo.readAllFor != "account-1" {
		t.Fatalf("notification calls were not scoped to the authenticated user: %+v", repo)
	}
}

func TestNotificationOperationsRequireAuthenticatedUser(t *testing.T) {
	svc := New(&notificationRepoFake{})
	if _, err := svc.ListNotifications(context.Background()); err == nil {
		t.Fatal("expected unauthenticated list to fail")
	}
	if err := svc.MarkNotificationRead(context.Background(), "notification-1"); err == nil {
		t.Fatal("expected unauthenticated update to fail")
	}
	if err := svc.MarkAllNotificationsRead(context.Background()); err == nil {
		t.Fatal("expected unauthenticated update-all to fail")
	}
}
