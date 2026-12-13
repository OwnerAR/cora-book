package repository

import (
	"context"

	"github.com/jackc/pgx/v5"
	"github.com/qora-book/qora-book/backend/internal/model"
)

func insertNotificationTx(
	ctx context.Context,
	tx pgx.Tx,
	userID, eventType, title, message, transactionID string,
) error {
	if userID == "" {
		return nil
	}
	_, err := tx.Exec(ctx, `
		INSERT INTO notifications (
			user_id, event_type, title, message, transaction_id
		) VALUES (
			$1::uuid, $2, $3, $4, NULLIF($5, '')::uuid
		)
	`, userID, eventType, title, message, transactionID)
	return err
}

func (r *Repository) ListNotifications(ctx context.Context, userID string) (model.NotificationList, error) {
	result := model.NotificationList{Notifications: []model.Notification{}}
	if err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM notifications
		WHERE user_id = $1::uuid AND read_at IS NULL
	`, userID).Scan(&result.UnreadCount); err != nil {
		return result, err
	}

	rows, err := r.pool.Query(ctx, `
		SELECT id::text, event_type, title, message,
			COALESCE(transaction_id::text, ''), created_at, read_at
		FROM notifications
		WHERE user_id = $1::uuid
		ORDER BY created_at DESC
		LIMIT 100
	`, userID)
	if err != nil {
		return result, err
	}
	defer rows.Close()
	for rows.Next() {
		var notification model.Notification
		if err := rows.Scan(
			&notification.ID, &notification.EventType, &notification.Title,
			&notification.Message, &notification.TransactionID,
			&notification.CreatedAt, &notification.ReadAt,
		); err != nil {
			return result, err
		}
		result.Notifications = append(result.Notifications, notification)
	}
	return result, rows.Err()
}

func (r *Repository) UnreadNotificationCount(ctx context.Context, userID string) (int, error) {
	var n int
	err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM notifications
		WHERE user_id = $1::uuid AND read_at IS NULL
	`, userID).Scan(&n)
	return n, err
}

func (r *Repository) MarkNotificationRead(ctx context.Context, userID, notificationID string) error {
	tag, err := r.pool.Exec(ctx, `
		UPDATE notifications SET read_at = COALESCE(read_at, now())
		WHERE id = $1::uuid AND user_id = $2::uuid
	`, notificationID, userID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	r.emitNotifications(userID)
	return nil
}

func (r *Repository) MarkAllNotificationsRead(ctx context.Context, userID string) error {
	tag, err := r.pool.Exec(ctx, `
		UPDATE notifications SET read_at = now()
		WHERE user_id = $1::uuid AND read_at IS NULL
	`, userID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() > 0 {
		r.emitNotifications(userID)
	}
	return nil
}
