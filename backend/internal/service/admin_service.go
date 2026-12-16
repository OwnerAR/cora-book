package service

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/qora-book/qora-book/backend/internal/auth"
	"github.com/qora-book/qora-book/backend/internal/config"
	"github.com/qora-book/qora-book/backend/internal/mailer"
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/reportdate"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

type AdminService struct {
	authRepo *repository.AuthRepository
	bookRepo *repository.Repository
	authSvc  *AuthService
	cfg      config.Config
}

func NewAdminService(authRepo *repository.AuthRepository, bookRepo *repository.Repository, authSvc *AuthService, cfg config.Config) *AdminService {
	return &AdminService{authRepo: authRepo, bookRepo: bookRepo, authSvc: authSvc, cfg: cfg}
}

func (s *AdminService) ListUsers(ctx context.Context) ([]model.User, error) {
	list, err := s.authRepo.ListUsers(ctx)
	if err != nil {
		return nil, err
	}
	for i := range list {
		ids, err := s.authRepo.ListUserBranchIDs(ctx, list[i].ID)
		if err != nil {
			return nil, err
		}
		if len(ids) == 0 {
			ids = []string{list[i].CabangID}
		}
		list[i].CabangIds = ids
	}
	return list, nil
}

func (s *AdminService) ListBranches(ctx context.Context) ([]model.Branch, error) {
	return s.authRepo.ListBranches(ctx)
}

func (s *AdminService) CreateBranch(ctx context.Context, name string) (model.Branch, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return model.Branch{}, fmt.Errorf("nama cabang wajib diisi")
	}
	b, err := s.authRepo.CreateBranch(ctx, name)
	if err != nil {
		return model.Branch{}, mapBranchDBErr(err)
	}
	return b, nil
}

func (s *AdminService) UpdateBranch(ctx context.Context, id, name string) (model.Branch, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return model.Branch{}, fmt.Errorf("nama cabang wajib diisi")
	}
	b, err := s.authRepo.UpdateBranch(ctx, id, name)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Branch{}, fmt.Errorf("cabang tidak ditemukan")
		}
		return model.Branch{}, mapBranchDBErr(err)
	}
	return b, nil
}

func (s *AdminService) DeleteBranch(ctx context.Context, id string) error {
	block, err := s.authRepo.BranchDeleteBlockers(ctx, id)
	if err != nil {
		return err
	}
	if block.HasUsers {
		return fmt.Errorf("cabang masih dipakai pengguna — pindahkan atau nonaktifkan dulu")
	}
	if block.HasSales || block.HasMoves || block.HasStock {
		return fmt.Errorf("cabang masih punya riwayat penjualan atau stok — tidak bisa dihapus")
	}
	if err := s.authRepo.DeleteBranch(ctx, id); err != nil {
		return mapBranchDeleteErr(err)
	}
	return nil
}

func mapBranchDBErr(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return fmt.Errorf("nama cabang sudah dipakai")
	}
	return err
}

func mapBranchDeleteErr(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23503" {
		return fmt.Errorf("cabang masih terhubung ke data lain — pastikan tidak ada pengguna, transaksi, atau stok di cabang ini")
	}
	return err
}

func mapUserDBErr(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" && pgErr.ConstraintName == "users_email_key" {
		return fmt.Errorf("email sudah terdaftar — gunakan alamat lain")
	}
	return err
}

type CreateUserInput struct {
	Name       string
	Email      string
	Phone      string
	Password   string
	Role       string
	CabangID   string
	CabangIDs  []string
}

func (s *AdminService) CreateUser(ctx context.Context, in CreateUserInput) (model.User, error) {
	branchIDs := in.CabangIDs
	if len(branchIDs) == 0 && in.CabangID != "" {
		branchIDs = []string{in.CabangID}
	}
	if in.Name == "" || in.Email == "" || len(branchIDs) == 0 {
		return model.User{}, fmt.Errorf("nama, email, dan minimal satu cabang wajib diisi")
	}
	mcfg, err := s.authSvc.resolveMailer(ctx)
	if err != nil || !mcfg.Valid() {
		return model.User{}, fmt.Errorf("SMTP belum dikonfigurasi — atur di Pengaturan agar password bisa dikirim ke email")
	}
	role := in.Role
	if role == "" {
		role = "operator"
	}
	if role != "admin" && role != "operator" {
		return model.User{}, fmt.Errorf("role tidak valid")
	}
	plain, err := auth.NewTemporaryPassword()
	if err != nil {
		return model.User{}, fmt.Errorf("gagal membuat password")
	}
	hash, err := auth.HashPassword(plain)
	if err != nil {
		return model.User{}, err
	}
	email := strings.TrimSpace(in.Email)
	u, err := s.authRepo.CreateUser(ctx, in.Name, email, in.Phone, hash, role, branchIDs[0])
	if err != nil {
		return u, mapUserDBErr(err)
	}
	if err := s.authRepo.ReplaceUserBranches(ctx, u.ID, branchIDs); err != nil {
		_ = s.authRepo.DeleteUser(ctx, u.ID)
		return u, err
	}
	u, err = s.authRepo.GetUserByID(ctx, u.ID)
	if err != nil {
		_ = s.authRepo.DeleteUser(ctx, u.ID)
		return model.User{}, err
	}
	if err := mailer.SendWelcomeCredentials(mcfg, email, in.Name, plain); err != nil {
		_ = s.authRepo.DeleteUser(ctx, u.ID)
		return model.User{}, fmt.Errorf("gagal mengirim email password — periksa pengaturan SMTP")
	}
	return u, nil
}

type UpdateUserInput struct {
	Name      string
	Phone     string
	Role      string
	CabangID  string
	CabangIDs []string
	IsActive  *bool
	Password  string
}

func (s *AdminService) UpdateUser(ctx context.Context, id string, in UpdateUserInput) error {
	u, err := s.authRepo.GetUserByID(ctx, id)
	if err != nil {
		return err
	}
	name := u.Name
	if in.Name != "" {
		name = in.Name
	}
	phone := u.Phone
	if in.Phone != "" {
		phone = in.Phone
	}
	role := u.Role
	if in.Role != "" {
		if in.Role != "admin" && in.Role != "operator" {
			return fmt.Errorf("role tidak valid")
		}
		role = in.Role
	}
	branchIDs := in.CabangIDs
	if len(branchIDs) == 0 && in.CabangID != "" {
		branchIDs = []string{in.CabangID}
	}
	cabangID := u.CabangID
	if len(branchIDs) > 0 {
		cabangID = branchIDs[0]
	} else if in.CabangID != "" {
		cabangID = in.CabangID
	}
	isActive := u.IsActive
	if in.IsActive != nil {
		isActive = *in.IsActive
	}
	var passHash *string
	if in.Password != "" {
		if len(in.Password) < 8 {
			return fmt.Errorf("password minimal 8 karakter")
		}
		h, err := auth.HashPassword(in.Password)
		if err != nil {
			return err
		}
		passHash = &h
	}
	if err := s.authRepo.UpdateUser(ctx, id, name, phone, role, cabangID, isActive, passHash); err != nil {
		return err
	}
	if len(branchIDs) > 0 {
		return s.authRepo.ReplaceUserBranches(ctx, id, branchIDs)
	}
	return nil
}

func (s *AdminService) GetGeneralSettings(ctx context.Context) (model.GeneralSettings, error) {
	tz, err := s.bookRepo.GetReportTimezone(ctx)
	if err != nil {
		return model.GeneralSettings{}, err
	}
	return model.GeneralSettings{ReportTimezone: tz}, nil
}

func (s *AdminService) SaveGeneralSettings(ctx context.Context, in model.GeneralSettings) error {
	tz := strings.TrimSpace(in.ReportTimezone)
	if err := reportdate.ValidateTimezone(tz); err != nil {
		return err
	}
	return s.bookRepo.SetAppSetting(ctx, "report_timezone", tz)
}

func (s *AdminService) GetSecurity(ctx context.Context) (model.SecuritySettings, error) {
	otp, err := s.authRepo.EmailOtpRequired(ctx)
	return model.SecuritySettings{EmailOtpRequired: otp}, err
}

func (s *AdminService) SetEmailOtpRequired(ctx context.Context, required bool) error {
	if required {
		mcfg, err := s.authSvc.resolveMailer(ctx)
		if err != nil || !mcfg.Valid() {
			return fmt.Errorf("SMTP harus dikonfigurasi sebelum mengaktifkan 2FA")
		}
	}
	return s.authRepo.SetSetting(ctx, "email_otp_required", boolStr(required))
}

func boolStr(b bool) string {
	if b {
		return "true"
	}
	return "false"
}

func (s *AdminService) GetSMTPPublic(ctx context.Context) (model.SMTPSettingsPublic, error) {
	host, user, passEnc, fromEmail, fromName, port, useTLS, err := s.authRepo.SmtpFromDB(ctx)
	if err != nil {
		return model.SMTPSettingsPublic{}, err
	}
	if host == "" {
		return model.SMTPSettingsPublic{
			Host:       s.cfg.SMTPHost,
			Port:       s.cfg.SMTPPort,
			Username:   s.cfg.SMTPUsername,
			HasPassword: s.cfg.SMTPPassword != "",
			FromEmail:  s.cfg.SMTPFromEmail,
			FromName:   s.cfg.SMTPFromName,
			UseTLS:     s.cfg.SMTPUseTLS,
		}, nil
	}
	return model.SMTPSettingsPublic{
		Host: host, Port: port, Username: user, HasPassword: passEnc != "",
		FromEmail: fromEmail, FromName: fromName, UseTLS: useTLS,
	}, nil
}

func (s *AdminService) SaveSMTP(ctx context.Context, in model.SMTPSettings) error {
	if in.Host == "" || in.Port <= 0 || in.FromEmail == "" {
		return fmt.Errorf("host, port, dan email pengirim wajib diisi")
	}
	passEnc := ""
	if in.Password != "" {
		enc, err := auth.EncryptAESGCM(s.cfg.SettingsEncryptionKey, in.Password)
		if err != nil {
			return err
		}
		passEnc = enc
	} else {
		_, _, oldEnc, _, _, _, _, _ := s.authRepo.SmtpFromDB(ctx)
		passEnc = oldEnc
	}
	if passEnc == "" && s.cfg.SMTPPassword == "" {
		return fmt.Errorf("password SMTP wajib diisi")
	}
	return s.authRepo.SaveSMTP(ctx, in.Host, in.Port, in.Username, passEnc, in.FromEmail, in.FromName, in.UseTLS)
}

func (s *AdminService) TestSMTP(ctx context.Context, toEmail string) error {
	if toEmail == "" {
		return fmt.Errorf("alamat email tujuan wajib diisi")
	}
	mcfg, err := s.authSvc.resolveMailer(ctx)
	if err != nil || !mcfg.Valid() {
		return fmt.Errorf("SMTP belum lengkap")
	}
	return mailer.SendTest(mcfg, toEmail)
}