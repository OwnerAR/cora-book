package service

import (
	"context"
	"fmt"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func (s *Service) ListNotifications(ctx context.Context) (model.NotificationList, error) {
	user, ok := auth.UserFromContext(ctx)
	if !ok {
		return model.NotificationList{}, fmt.Errorf("sesi tidak valid")
	}
	return s.repo.ListNotifications(ctx, user.ID)
}

func (s *Service) UnreadNotificationCount(ctx context.Context) (int, error) {
	user, ok := auth.UserFromContext(ctx)
	if !ok {
		return 0, fmt.Errorf("sesi tidak valid")
	}
	return s.repo.UnreadNotificationCount(ctx, user.ID)
}

func (s *Service) MarkNotificationRead(ctx context.Context, notificationID string) error {
	user, ok := auth.UserFromContext(ctx)
	if !ok {
		return fmt.Errorf("sesi tidak valid")
	}
	return s.repo.MarkNotificationRead(ctx, user.ID, notificationID)
}

func (s *Service) MarkAllNotificationsRead(ctx context.Context) error {
	user, ok := auth.UserFromContext(ctx)
	if !ok {
		return fmt.Errorf("sesi tidak valid")
	}
	return s.repo.MarkAllNotificationsRead(ctx, user.ID)
}
