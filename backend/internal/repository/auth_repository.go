package repository

import (
	"context"
	"errors"
	"fmt"
	"strconv"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/realtime"
)

var ErrNotFound = errors.New("tidak ditemukan")

type AuthRepository struct {
	pool *pgxpool.Pool
	hub  *realtime.Hub
}

func NewAuth(pool *pgxpool.Pool) *AuthRepository {
	return &AuthRepository{pool: pool}
}

func (r *AuthRepository) SetHub(h *realtime.Hub) {
	r.hub = h
}

func (r *AuthRepository) CountUsers(ctx context.Context) (int, error) {
	var n int
	err := r.pool.QueryRow(ctx, `SELECT COUNT(*) FROM users`).Scan(&n)
	return n, err
}

func (r *AuthRepository) GetUserByEmailAndOrgSlug(ctx context.Context, email, orgSlug string) (model.User, string, error) {
	var u model.User
	var hash string
	err := r.pool.QueryRow(ctx, `
		SELECT u.id::text, u.name, u.email, u.phone, u.role::text, u.branch_id::text, b.name,
			u.organization_id::text, o.name, o.slug, u.is_active
		FROM users u
		JOIN organizations o ON o.id = u.organization_id
		JOIN branches b ON b.id = u.branch_id
		WHERE LOWER(u.email) = LOWER($1) AND LOWER(o.slug) = LOWER($2)
	`, email, orgSlug).Scan(
		&u.ID, &u.Name, &u.Email, &u.Phone, &u.Role, &u.CabangID, &u.CabangName,
		&u.OrganizationID, &u.OrganizationName, &u.OrganizationSlug, &u.IsActive,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return u, "", ErrNotFound
	}
	if err != nil {
		return u, "", err
	}
	err = r.pool.QueryRow(ctx, `SELECT password_hash FROM users WHERE id = $1`, u.ID).Scan(&hash)
	return u, hash, err
}

func (r *AuthRepository) GetUserByID(ctx context.Context, id string) (model.User, error) {
	var u model.User
	err := r.pool.QueryRow(ctx, `
		SELECT u.id::text, u.name, u.email, u.phone, u.role::text, u.branch_id::text, b.name,
			u.organization_id::text, o.name, o.slug, u.is_active, u.created_at
		FROM users u
		JOIN organizations o ON o.id = u.organization_id
		JOIN branches b ON b.id = u.branch_id
		WHERE u.id = $1
	`, id).Scan(
		&u.ID, &u.Name, &u.Email, &u.Phone, &u.Role, &u.CabangID, &u.CabangName,
		&u.OrganizationID, &u.OrganizationName, &u.OrganizationSlug, &u.IsActive, &u.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return u, ErrNotFound
	}
	return u, err
}

func (r *AuthRepository) CreateUser(ctx context.Context, name, email, phone, passwordHash, role, branchID string) (model.User, error) {
	var u model.User
	err := r.pool.QueryRow(ctx, `
		INSERT INTO users (name, email, phone, password_hash, role, branch_id, organization_id)
		SELECT $1, $2, $3, $4, $5::user_role, $6::uuid, b.organization_id
		FROM branches b WHERE b.id = $6::uuid
		RETURNING id::text
	`, name, email, phone, passwordHash, role, branchID).Scan(&u.ID)
	if err != nil {
		return u, err
	}
	if err := r.ReplaceUserBranches(ctx, u.ID, []string{branchID}); err != nil {
		return u, err
	}
	return r.GetUserByID(ctx, u.ID)
}

func (r *AuthRepository) DeleteUser(ctx context.Context, id string) error {
	_, err := r.pool.Exec(ctx, `DELETE FROM users WHERE id = $1`, id)
	return err
}

func (r *AuthRepository) ListUsers(ctx context.Context, organizationID string) ([]model.User, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT u.id::text, u.name, u.email, u.phone, u.role::text, u.branch_id::text, b.name,
			u.organization_id::text, o.name, o.slug, u.is_active, u.created_at
		FROM users u
		JOIN organizations o ON o.id = u.organization_id
		JOIN branches b ON b.id = u.branch_id
		WHERE u.organization_id = $1::uuid
		ORDER BY u.created_at DESC
	`, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.User
	for rows.Next() {
		var u model.User
		if err := rows.Scan(
			&u.ID, &u.Name, &u.Email, &u.Phone, &u.Role, &u.CabangID, &u.CabangName,
			&u.OrganizationID, &u.OrganizationName, &u.OrganizationSlug, &u.IsActive, &u.CreatedAt,
		); err != nil {
			return nil, err
		}
		out = append(out, u)
	}
	return out, rows.Err()
}

func (r *AuthRepository) UpdateUser(ctx context.Context, id, name, phone, role, branchID string, isActive bool, passwordHash *string) error {
	_, err := r.pool.Exec(ctx, `
		UPDATE users SET name = $2, phone = $3, role = $4::user_role, branch_id = $5,
			is_active = $6, password_hash = COALESCE($7, password_hash), updated_at = now()
		WHERE id = $1
	`, id, name, phone, role, branchID, isActive, passwordHash)
	return err
}

func (r *AuthRepository) GetPasswordHash(ctx context.Context, userID string) (string, error) {
	var hash string
	err := r.pool.QueryRow(ctx, `SELECT password_hash FROM users WHERE id = $1`, userID).Scan(&hash)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", ErrNotFound
	}
	return hash, err
}

func (r *AuthRepository) EmailTakenByOther(ctx context.Context, email, userID string) (bool, error) {
	var id string
	err := r.pool.QueryRow(ctx, `
		SELECT id::text FROM users u
		WHERE LOWER(u.email) = LOWER($1)
		  AND u.organization_id = (SELECT organization_id FROM users WHERE id = $2::uuid)
	`, email, userID).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return id != userID, nil
}

func (r *AuthRepository) UpdateOwnCredentials(ctx context.Context, userID string, email *string, passwordHash *string) error {
	_, err := r.pool.Exec(ctx, `
		UPDATE users SET
			email = CASE WHEN $2::text IS NOT NULL THEN $2 ELSE email END,
			password_hash = COALESCE($3, password_hash),
			updated_at = now()
		WHERE id = $1
	`, userID, email, passwordHash)
	return err
}

func (r *AuthRepository) DefaultBranchID(ctx context.Context) (string, error) {
	var id string
	err := r.pool.QueryRow(ctx, `SELECT id::text FROM branches ORDER BY created_at LIMIT 1`).Scan(&id)
	return id, err
}

func (r *AuthRepository) ListBranches(ctx context.Context, organizationID string) ([]model.Branch, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id::text, name FROM branches
		WHERE organization_id = $1::uuid
		ORDER BY name
	`, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.Branch
	for rows.Next() {
		var b model.Branch
		if err := rows.Scan(&b.ID, &b.Name); err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}

func (r *AuthRepository) CreateBranch(ctx context.Context, organizationID, name string) (model.Branch, error) {
	var b model.Branch
	err := r.pool.QueryRow(ctx, `
		INSERT INTO branches (name, organization_id) VALUES ($1, $2::uuid)
		RETURNING id::text, name
	`, name, organizationID).Scan(&b.ID, &b.Name)
	if err != nil {
		return b, err
	}
	return b, r.seedDefaultBalanceSources(ctx, b.ID)
}

func (r *AuthRepository) seedDefaultBalanceSources(ctx context.Context, branchID string) error {
	_, err := r.pool.Exec(ctx, `
		INSERT INTO balance_sources (name, kind, provider, branch_id) VALUES
			('Kas laci', 'cash', NULL, $1::uuid),
			('Saldo PPOB (Payzone)', 'ppob', 'payzone', $1::uuid),
			('Rekening / m-banking', 'bank', NULL, $1::uuid),
			('Lakupandai / agen', 'agent', 'lakupandai', $1::uuid)
	`, branchID)
	return err
}

func (r *AuthRepository) UpdateBranch(ctx context.Context, id, name string) (model.Branch, error) {
	var b model.Branch
	err := r.pool.QueryRow(ctx, `
		UPDATE branches SET name = $2 WHERE id = $1::uuid
		RETURNING id::text, name
	`, id, name).Scan(&b.ID, &b.Name)
	return b, err
}

type BranchDeleteBlockers struct {
	HasUsers   bool
	HasSales   bool
	HasMoves   bool
	HasStock   bool
}

func (r *AuthRepository) BranchDeleteBlockers(ctx context.Context, branchID string) (BranchDeleteBlockers, error) {
	var b BranchDeleteBlockers
	err := r.pool.QueryRow(ctx, `
		SELECT
			EXISTS (SELECT 1 FROM user_branches WHERE branch_id = $1::uuid)
				OR EXISTS (SELECT 1 FROM users WHERE branch_id = $1::uuid),
			EXISTS (SELECT 1 FROM voucher_sales WHERE branch_id = $1::uuid),
			EXISTS (SELECT 1 FROM stock_movements WHERE branch_id = $1::uuid),
			EXISTS (SELECT 1 FROM stock_levels WHERE branch_id = $1::uuid AND qty > 0)
	`, branchID).Scan(&b.HasUsers, &b.HasSales, &b.HasMoves, &b.HasStock)
	return b, err
}

func (r *AuthRepository) DeleteBranch(ctx context.Context, id string) error {
	if _, err := r.pool.Exec(ctx, `
		UPDATE sessions SET active_branch_id = NULL WHERE active_branch_id = $1::uuid
	`, id); err != nil {
		return err
	}
	tag, err := r.pool.Exec(ctx, `DELETE FROM branches WHERE id = $1::uuid`, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("cabang tidak ditemukan")
	}
	return nil
}

func (r *AuthRepository) CreateSession(ctx context.Context, userID, tokenHash, activeBranchID string, expiresAt time.Time) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	var user model.User
	if err := tx.QueryRow(ctx, `
		SELECT id::text, name, email, role::text
		FROM users WHERE id = $1::uuid FOR UPDATE
	`, userID).Scan(&user.ID, &user.Name, &user.Email, &user.Role); err != nil {
		return err
	}

	var activeSessions int
	if err := tx.QueryRow(ctx, `
		SELECT COUNT(*) FROM sessions
		WHERE user_id = $1::uuid AND expires_at > now()
	`, userID).Scan(&activeSessions); err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO sessions (user_id, token_hash, expires_at, active_branch_id, organization_id)
		SELECT $1, $2, $3, $4::uuid, u.organization_id
		FROM users u WHERE u.id = $1::uuid
	`, userID, tokenHash, expiresAt, activeBranchID); err != nil {
		return err
	}

	var notifyUserIDs []string
	if activeSessions > 0 {
		if _, err := tx.Exec(ctx, `
			INSERT INTO notifications (user_id, event_type, title, message)
			VALUES ($1::uuid, 'multiple_sessions', 'Sesi login ganda',
				'Akun Anda digunakan di lebih dari satu sesi. Jika bukan Anda, segera ganti kata sandi dan hubungi admin.')
		`, userID); err != nil {
			return err
		}
		notifyUserIDs = append(notifyUserIDs, userID)
		adminMessage := fmt.Sprintf(
			"Akun %s (%s) digunakan di lebih dari satu sesi aktif.", user.Name, user.Email,
		)
		adminRows, err := tx.Query(ctx, `
			INSERT INTO notifications (user_id, event_type, title, message)
			SELECT id, 'multiple_sessions', 'Sesi login ganda', $1
			FROM users
			WHERE role = 'admin' AND is_active = true AND id <> $2::uuid
			  AND organization_id = (SELECT organization_id FROM users WHERE id = $2::uuid)
			RETURNING user_id::text
		`, adminMessage, userID)
		if err != nil {
			return err
		}
		for adminRows.Next() {
			var adminID string
			if err := adminRows.Scan(&adminID); err != nil {
				adminRows.Close()
				return err
			}
			notifyUserIDs = append(notifyUserIDs, adminID)
		}
		if err := adminRows.Err(); err != nil {
			adminRows.Close()
			return err
		}
		adminRows.Close()
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}
	if r.hub != nil && len(notifyUserIDs) > 0 {
		r.hub.PublishNotifications(notifyUserIDs...)
	}
	return nil
}

func (r *AuthRepository) UserDefaultBranchID(ctx context.Context, userID string) (string, error) {
	var id string
	err := r.pool.QueryRow(ctx, `SELECT branch_id::text FROM users WHERE id = $1`, userID).Scan(&id)
	return id, err
}

func (r *AuthRepository) ReplaceUserBranches(ctx context.Context, userID string, branchIDs []string) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if _, err := tx.Exec(ctx, `DELETE FROM user_branches WHERE user_id = $1`, userID); err != nil {
		return err
	}
	for _, bid := range branchIDs {
		if bid == "" {
			continue
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO user_branches (user_id, branch_id) VALUES ($1, $2::uuid)
			ON CONFLICT DO NOTHING
		`, userID, bid); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

func (r *AuthRepository) ListUserBranchIDs(ctx context.Context, userID string) ([]string, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT branch_id::text FROM user_branches WHERE user_id = $1::uuid ORDER BY branch_id
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		out = append(out, id)
	}
	return out, rows.Err()
}

func (r *AuthRepository) ListCabangOptionsForUser(ctx context.Context, userID, role, organizationID string) ([]model.Branch, error) {
	if role == "admin" || role == "super_admin" {
		return r.ListBranches(ctx, organizationID)
	}
	rows, err := r.pool.Query(ctx, `
		SELECT b.id::text, b.name
		FROM user_branches ub
		JOIN branches b ON b.id = ub.branch_id
		WHERE ub.user_id = $1::uuid AND b.organization_id = $2::uuid
		ORDER BY b.name
	`, userID, organizationID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []model.Branch
	for rows.Next() {
		var b model.Branch
		if err := rows.Scan(&b.ID, &b.Name); err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}

func (r *AuthRepository) UserCanAccessBranch(ctx context.Context, userID, role, organizationID, branchID string) (bool, error) {
	if role == "admin" || role == "super_admin" {
		var n int
		err := r.pool.QueryRow(ctx, `
			SELECT COUNT(*) FROM branches
			WHERE id = $1::uuid AND organization_id = $2::uuid
		`, branchID, organizationID).Scan(&n)
		return n > 0, err
	}
	var n int
	err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM user_branches ub
		JOIN branches b ON b.id = ub.branch_id
		WHERE ub.user_id = $1::uuid AND ub.branch_id = $2::uuid AND b.organization_id = $3::uuid
	`, userID, branchID, organizationID).Scan(&n)
	return n > 0, err
}

func (r *AuthRepository) BranchInOrganization(ctx context.Context, organizationID, branchID string) (bool, error) {
	var n int
	err := r.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM branches WHERE id = $1::uuid AND organization_id = $2::uuid
	`, branchID, organizationID).Scan(&n)
	return n > 0, err
}

func (r *AuthRepository) UpdateSessionActiveBranch(ctx context.Context, tokenHash, branchID string) error {
	tag, err := r.pool.Exec(ctx, `
		UPDATE sessions SET active_branch_id = $2::uuid
		WHERE token_hash = $1 AND expires_at > now()
	`, tokenHash, branchID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *AuthRepository) TouchSession(ctx context.Context, tokenHash string) error {
	_, err := r.pool.Exec(ctx, `
		UPDATE sessions SET last_seen_at = now()
		WHERE token_hash = $1 AND expires_at > now()
	`, tokenHash)
	return err
}

func (r *AuthRepository) DeleteSession(ctx context.Context, tokenHash string) error {
	_, err := r.pool.Exec(ctx, `DELETE FROM sessions WHERE token_hash = $1`, tokenHash)
	return err
}

func (r *AuthRepository) GetUserBySession(ctx context.Context, tokenHash string, maxIdle time.Duration) (model.User, error) {
	var u model.User
	idleSec := int64(maxIdle / time.Second)
	err := r.pool.QueryRow(ctx, `
		SELECT u.id::text, u.name, u.email, u.phone, u.role::text,
			COALESCE(s.active_branch_id, u.branch_id)::text, b.name,
			u.organization_id::text, o.name, o.slug, u.is_active
		FROM sessions s
		JOIN users u ON u.id = s.user_id
		JOIN organizations o ON o.id = u.organization_id
		JOIN branches b ON b.id = COALESCE(s.active_branch_id, u.branch_id)
		WHERE s.token_hash = $1
			AND s.expires_at > now()
			AND ($2::bigint = 0 OR s.last_seen_at > now() - ($2::bigint * interval '1 second'))
	`, tokenHash, idleSec).Scan(
		&u.ID, &u.Name, &u.Email, &u.Phone, &u.Role, &u.CabangID, &u.CabangName,
		&u.OrganizationID, &u.OrganizationName, &u.OrganizationSlug, &u.IsActive,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return u, ErrNotFound
	}
	return u, err
}

func (r *AuthRepository) UpsertOTP(ctx context.Context, userID, email, codeHash string, expiresAt time.Time) error {
	_, err := r.pool.Exec(ctx, `DELETE FROM login_otps WHERE user_id = $1`, userID)
	if err != nil {
		return err
	}
	_, err = r.pool.Exec(ctx, `
		INSERT INTO login_otps (user_id, email, code_hash, expires_at)
		VALUES ($1, $2, $3, $4)
	`, userID, email, codeHash, expiresAt)
	return err
}

func (r *AuthRepository) VerifyOTP(ctx context.Context, email, orgSlug, codeHash string) (string, error) {
	var userID string
	var storedHash string
	var expiresAt time.Time
	var attempts int
	err := r.pool.QueryRow(ctx, `
		SELECT lo.user_id::text, lo.code_hash, lo.expires_at, lo.attempts
		FROM login_otps lo
		JOIN users u ON u.id = lo.user_id
		JOIN organizations o ON o.id = u.organization_id
		WHERE LOWER(lo.email) = LOWER($1) AND LOWER(o.slug) = LOWER($2)
		ORDER BY lo.created_at DESC
		LIMIT 1
	`, email, orgSlug).Scan(&userID, &storedHash, &expiresAt, &attempts)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", ErrNotFound
	}
	if err != nil {
		return "", err
	}
	if time.Now().After(expiresAt) {
		return "", fmt.Errorf("Kode salah atau kedaluwarsa")
	}
	if attempts >= 5 {
		return "", fmt.Errorf("Kode salah atau kedaluwarsa")
	}
	if storedHash != codeHash {
		_, _ = r.pool.Exec(ctx, `UPDATE login_otps SET attempts = attempts + 1 WHERE user_id = $1`, userID)
		return "", fmt.Errorf("Kode salah atau kedaluwarsa")
	}
	_, _ = r.pool.Exec(ctx, `DELETE FROM login_otps WHERE user_id = $1`, userID)
	return userID, nil
}

func (r *AuthRepository) GetSetting(ctx context.Context, key string) (string, error) {
	var v string
	err := r.pool.QueryRow(ctx, `SELECT value FROM app_settings WHERE key = $1`, key).Scan(&v)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", nil
	}
	return v, err
}

func (r *AuthRepository) SetSetting(ctx context.Context, key, value string) error {
	_, err := r.pool.Exec(ctx, `
		INSERT INTO app_settings (key, value, updated_at) VALUES ($1, $2, now())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`, key, value)
	return err
}

func (r *AuthRepository) EmailOtpRequiredForOrg(ctx context.Context, organizationID string) (bool, error) {
	v, err := r.GetTenantSetting(ctx, organizationID, "email_otp_required")
	if errors.Is(err, ErrNotFound) {
		v, err = r.GetSetting(ctx, "email_otp_required")
	}
	if err != nil || v == "" {
		return false, err
	}
	return v == "true" || v == "1", nil
}

func (r *AuthRepository) SmtpFromDB(ctx context.Context) (host, user, passEnc, fromEmail, fromName string, port int, useTLS bool, err error) {
	host, _ = r.GetSetting(ctx, "smtp_host")
	portStr, _ := r.GetSetting(ctx, "smtp_port")
	user, _ = r.GetSetting(ctx, "smtp_username")
	passEnc, _ = r.GetSetting(ctx, "smtp_password_enc")
	fromEmail, _ = r.GetSetting(ctx, "smtp_from_email")
	fromName, _ = r.GetSetting(ctx, "smtp_from_name")
	tlsStr, _ := r.GetSetting(ctx, "smtp_use_tls")
	if portStr != "" {
		port, _ = strconv.Atoi(portStr)
	}
	useTLS = tlsStr != "false"
	return host, user, passEnc, fromEmail, fromName, port, useTLS, nil
}

func (r *AuthRepository) SaveSMTP(ctx context.Context, host string, port int, username, passwordEnc, fromEmail, fromName string, useTLS bool) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	kv := map[string]string{
		"smtp_host":           host,
		"smtp_port":           strconv.Itoa(port),
		"smtp_username":       username,
		"smtp_from_email":     fromEmail,
		"smtp_from_name":      fromName,
		"smtp_use_tls":        boolStr(useTLS),
	}
	if passwordEnc != "" {
		kv["smtp_password_enc"] = passwordEnc
	}
	for k, v := range kv {
		if _, err := tx.Exec(ctx, `
			INSERT INTO app_settings (key, value, updated_at) VALUES ($1, $2, now())
			ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
		`, k, v); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

func boolStr(b bool) string {
	if b {
		return "true"
	}
	return "false"
}

func (r *AuthRepository) AssistantFromDB(ctx context.Context) (enabled bool, keyEnc, model string, err error) {
	enStr, _ := r.GetSetting(ctx, "assistant_enabled")
	enabled = enStr == "true" || enStr == "1"
	keyEnc, _ = r.GetSetting(ctx, "openai_api_key_enc")
	model, _ = r.GetSetting(ctx, "openai_model")
	return enabled, keyEnc, model, nil
}

func (r *AuthRepository) SmtpFromTenant(ctx context.Context, organizationID string) (host, user, passEnc, fromEmail, fromName string, port int, useTLS bool, err error) {
	if organizationID == "" {
		return "", "", "", "", "", 0, true, nil
	}
	host, _ = r.GetTenantSetting(ctx, organizationID, "smtp_host")
	portStr, _ := r.GetTenantSetting(ctx, organizationID, "smtp_port")
	user, _ = r.GetTenantSetting(ctx, organizationID, "smtp_username")
	passEnc, _ = r.GetTenantSetting(ctx, organizationID, "smtp_password_enc")
	fromEmail, _ = r.GetTenantSetting(ctx, organizationID, "smtp_from_email")
	fromName, _ = r.GetTenantSetting(ctx, organizationID, "smtp_from_name")
	tlsStr, _ := r.GetTenantSetting(ctx, organizationID, "smtp_use_tls")
	if portStr != "" {
		port, _ = strconv.Atoi(portStr)
	}
	useTLS = tlsStr != "false"
	return host, user, passEnc, fromEmail, fromName, port, useTLS, nil
}

func (r *AuthRepository) SaveTenantSMTP(ctx context.Context, organizationID string, host string, port int, username, passwordEnc, fromEmail, fromName string, useTLS bool) error {
	kv := map[string]string{
		"smtp_host":       host,
		"smtp_port":       strconv.Itoa(port),
		"smtp_username":   username,
		"smtp_from_email": fromEmail,
		"smtp_from_name":  fromName,
		"smtp_use_tls":    boolStr(useTLS),
	}
	if passwordEnc != "" {
		kv["smtp_password_enc"] = passwordEnc
	}
	for k, v := range kv {
		if err := r.SetTenantSetting(ctx, organizationID, k, v); err != nil {
			return err
		}
	}
	return nil
}

func (r *AuthRepository) AssistantFromTenant(ctx context.Context, organizationID string) (enabled bool, keyEnc, model string, err error) {
	enStr, err := r.GetTenantSetting(ctx, organizationID, "assistant_enabled")
	if errors.Is(err, ErrNotFound) {
		return false, "", "", nil
	}
	if err != nil {
		return false, "", "", err
	}
	enabled = enStr == "true" || enStr == "1"
	keyEnc, _ = r.GetTenantSetting(ctx, organizationID, "openai_api_key_enc")
	model, _ = r.GetTenantSetting(ctx, organizationID, "openai_model")
	return enabled, keyEnc, model, nil
}

func (r *AuthRepository) SaveTenantAssistant(ctx context.Context, organizationID string, enabled bool, keyEnc, model string) error {
	if err := r.SetTenantSetting(ctx, organizationID, "assistant_enabled", boolStr(enabled)); err != nil {
		return err
	}
	if model != "" {
		if err := r.SetTenantSetting(ctx, organizationID, "openai_model", model); err != nil {
			return err
		}
	}
	if keyEnc != "" {
		return r.SetTenantSetting(ctx, organizationID, "openai_api_key_enc", keyEnc)
	}
	return nil
}

func (r *AuthRepository) SaveAssistant(ctx context.Context, enabled bool, keyEnc, model string) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	kv := map[string]string{
		"assistant_enabled": boolStr(enabled),
		"openai_model":      model,
	}
	if keyEnc != "" {
		kv["openai_api_key_enc"] = keyEnc
	}
	for k, v := range kv {
		if _, err := tx.Exec(ctx, `
			INSERT INTO app_settings (key, value, updated_at) VALUES ($1, $2, now())
			ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
		`, k, v); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}
