package service

import (
	"context"
	"fmt"
	"log/slog"
	"net/mail"
	"strings"
	"time"

	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/config"
	"github.com/qora-book/qora-book/backend/internal/mailer"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

type AuthService struct {
	authRepo *repository.AuthRepository
	cfg      config.Config
	log      *slog.Logger
}

func NewAuthService(authRepo *repository.AuthRepository, cfg config.Config, log *slog.Logger) *AuthService {
	return &AuthService{authRepo: authRepo, cfg: cfg, log: log}
}

func (s *AuthService) AuthConfig(ctx context.Context) (model.AuthConfig, error) {
	mcfg, err := s.resolvePlatformMailer(ctx)
	if err != nil {
		return model.AuthConfig{}, err
	}
	firebaseApp, firebaseLanding := FirebaseConfigsFromDB(ctx, s.authRepo)
	return model.AuthConfig{
		EmailOtpRequired:          false,
		SmtpConfigured:            mcfg.Valid(),
		PublicRegistrationEnabled: publicRegistrationFromDB(ctx, s.authRepo, s.cfg.PublicRegistrationEnabled),
		FirebaseApp:               firebaseApp,
		FirebaseLanding:           firebaseLanding,
	}, nil
}

func (s *AuthService) Bootstrap(ctx context.Context, token, name, email, phone, password string) (model.User, error) {
	if s.cfg.BootstrapToken == "" || token != s.cfg.BootstrapToken {
		return model.User{}, fmt.Errorf("token bootstrap tidak valid")
	}
	n, err := s.authRepo.CountUsers(ctx)
	if err != nil {
		return model.User{}, err
	}
	if n > 0 {
		return model.User{}, fmt.Errorf("bootstrap hanya untuk instalasi awal")
	}
	if name == "" {
		name = s.cfg.BootstrapAdminName
	}
	if email == "" {
		email = s.cfg.BootstrapAdminEmail
	}
	if password == "" {
		password = s.cfg.BootstrapAdminPassword
	}
	if email == "" || password == "" {
		return model.User{}, fmt.Errorf("email dan password wajib diisi")
	}
	if len(password) < 8 {
		return model.User{}, fmt.Errorf("password minimal 8 karakter")
	}
	branchID, err := s.authRepo.DefaultBranchID(ctx)
	if err != nil {
		return model.User{}, err
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		return model.User{}, err
	}
	return s.authRepo.CreateUser(ctx, name, strings.TrimSpace(email), phone, hash, "admin", branchID)
}

func (s *AuthService) Login(ctx context.Context, orgSlug, email, password string) (model.LoginResult, string, string, error) {
	orgSlug = strings.TrimSpace(orgSlug)
	if orgSlug == "" {
		return model.LoginResult{}, "", "", fmt.Errorf("kode usaha wajib diisi")
	}
	u, hash, err := s.authRepo.GetUserByEmailAndOrgSlug(ctx, email, orgSlug)
	if err != nil {
		return model.LoginResult{}, "", "", fmt.Errorf("email, kode usaha, atau password salah")
	}
	if !u.IsActive {
		return model.LoginResult{}, "", "", fmt.Errorf("akun nonaktif")
	}
	if !auth.CheckPassword(hash, password) {
		return model.LoginResult{}, "", "", fmt.Errorf("email, kode usaha, atau password salah")
	}
	otpRequired, err := s.authRepo.EmailOtpRequiredForOrg(ctx, u.OrganizationID)
	if err != nil {
		return model.LoginResult{}, "", "", err
	}
	if otpRequired {
		mcfg, err := s.resolveMailerForOrg(ctx, u.OrganizationID)
		if err != nil || !mcfg.Valid() {
			return model.LoginResult{}, "", "", fmt.Errorf("2FA aktif tetapi SMTP belum dikonfigurasi")
		}
		code, err := auth.NewOTPCode()
		if err != nil {
			return model.LoginResult{}, "", "", err
		}
		codeHash := auth.HashToken(code)
		expires := time.Now().Add(10 * time.Minute)
		if err := s.authRepo.UpsertOTP(ctx, u.ID, u.Email, codeHash, expires); err != nil {
			return model.LoginResult{}, "", "", err
		}
		if err := mailer.SendOTP(mcfg, u.Email, code); err != nil {
			return model.LoginResult{}, "", "", fmt.Errorf("gagal mengirim kode OTP")
		}
		if s.cfg.LogOTP {
			s.log.Info("OTP dev", "email", u.Email, "code", code)
		}
		return model.LoginResult{OtpRequired: true, Email: u.Email}, "", "", nil
	}
	raw, th, err := s.createSession(ctx, u.ID)
	return model.LoginResult{OtpRequired: false}, raw, th, err
}

func (s *AuthService) VerifyOTP(ctx context.Context, orgSlug, email, code string) (string, string, error) {
	code = strings.TrimSpace(code)
	orgSlug = strings.TrimSpace(orgSlug)
	if len(code) != 6 {
		return "", "", fmt.Errorf("Kode salah atau kedaluwarsa")
	}
	if orgSlug == "" {
		return "", "", fmt.Errorf("kode usaha wajib diisi")
	}
	userID, err := s.authRepo.VerifyOTP(ctx, email, orgSlug, auth.HashToken(code))
	if err != nil {
		return "", "", err
	}
	raw, th, err := s.createSession(ctx, userID)
	return raw, th, err
}

func (s *AuthService) createSession(ctx context.Context, userID string) (raw, tokenHash string, err error) {
	raw, tokenHash, err = auth.NewSessionToken()
	if err != nil {
		return "", "", err
	}
	expires := time.Now().Add(s.cfg.SessionTTL)
	activeBranch, err := s.authRepo.UserDefaultBranchID(ctx, userID)
	if err != nil {
		return "", "", err
	}
	if err := s.authRepo.CreateSession(ctx, userID, tokenHash, activeBranch, expires); err != nil {
		return "", "", err
	}
	return raw, tokenHash, nil
}

func (s *AuthService) Logout(ctx context.Context, tokenRaw string) error {
	if tokenRaw == "" {
		return nil
	}
	return s.authRepo.DeleteSession(ctx, auth.HashToken(tokenRaw))
}

func (s *AuthService) Me(ctx context.Context, tokenRaw string) (model.User, error) {
	if tokenRaw == "" {
		return model.User{}, repository.ErrNotFound
	}
	u, err := s.userFromSessionHash(ctx, auth.HashToken(tokenRaw))
	if err != nil {
		return u, err
	}
	return s.fillCabangMeta(ctx, u)
}

func (s *AuthService) SetActiveCabang(ctx context.Context, tokenRaw, cabangID string) (model.User, error) {
	if tokenRaw == "" || cabangID == "" {
		return model.User{}, fmt.Errorf("cabang tidak valid")
	}
	hash := auth.HashToken(tokenRaw)
	u, err := s.userFromSessionHash(ctx, hash)
	if err != nil {
		return model.User{}, err
	}
	ok, err := s.authRepo.UserCanAccessBranch(ctx, u.ID, u.Role, u.OrganizationID, cabangID)
	if err != nil {
		return model.User{}, err
	}
	if !ok {
		return model.User{}, fmt.Errorf("Anda tidak ditugaskan di cabang ini")
	}
	if err := s.authRepo.UpdateSessionActiveBranch(ctx, hash, cabangID); err != nil {
		return model.User{}, err
	}
	return s.Me(ctx, tokenRaw)
}

func (s *AuthService) fillCabangMeta(ctx context.Context, u model.User) (model.User, error) {
	opts, err := s.authRepo.ListCabangOptionsForUser(ctx, u.ID, u.Role, u.OrganizationID)
	if err != nil {
		return u, err
	}
	u.CabangOptions = opts
	u.CabangIds = make([]string, len(opts))
	for i, o := range opts {
		u.CabangIds[i] = o.ID
	}
	return u, nil
}

func (s *AuthService) SessionUser(ctx context.Context, tokenHash string) (model.User, error) {
	return s.userFromSessionHash(ctx, tokenHash)
}

func (s *AuthService) userFromSessionHash(ctx context.Context, tokenHash string) (model.User, error) {
	u, err := s.authRepo.GetUserBySession(ctx, tokenHash, s.cfg.SessionIdle)
	if err != nil {
		return u, err
	}
	_ = s.authRepo.TouchSession(ctx, tokenHash)
	return u, nil
}

func (s *AuthService) UpdateProfile(ctx context.Context, userID, currentPassword, newEmail, newPassword string) (model.User, error) {
	if currentPassword == "" {
		return model.User{}, fmt.Errorf("password saat ini wajib diisi")
	}
	u, err := s.authRepo.GetUserByID(ctx, userID)
	if err != nil {
		return model.User{}, fmt.Errorf("pengguna tidak ditemukan")
	}
	if !u.IsActive {
		return model.User{}, fmt.Errorf("akun nonaktif")
	}
	hash, err := s.authRepo.GetPasswordHash(ctx, userID)
	if err != nil {
		return model.User{}, err
	}
	if !auth.CheckPassword(hash, currentPassword) {
		return model.User{}, fmt.Errorf("password saat ini salah")
	}

	newEmail = strings.TrimSpace(newEmail)
	newPassword = strings.TrimSpace(newPassword)
	emailChange := newEmail != "" && !strings.EqualFold(newEmail, u.Email)
	var emailPtr *string
	if emailChange {
		if _, err := mail.ParseAddress(newEmail); err != nil {
			return model.User{}, fmt.Errorf("format email tidak valid")
		}
		taken, err := s.authRepo.EmailTakenByOther(ctx, newEmail, userID) // scoped org in repo
		if err != nil {
			return model.User{}, err
		}
		if taken {
			return model.User{}, fmt.Errorf("email sudah dipakai")
		}
		emailPtr = &newEmail
	}
	var passPtr *string
	if newPassword != "" {
		if len(newPassword) < 8 {
			return model.User{}, fmt.Errorf("password minimal 8 karakter")
		}
		h, err := auth.HashPassword(newPassword)
		if err != nil {
			return model.User{}, err
		}
		passPtr = &h
	}
	if emailPtr == nil && passPtr == nil {
		return model.User{}, fmt.Errorf("tidak ada perubahan")
	}
	if err := s.authRepo.UpdateOwnCredentials(ctx, userID, emailPtr, passPtr); err != nil {
		return model.User{}, err
	}
	return s.authRepo.GetUserByID(ctx, userID)
}
