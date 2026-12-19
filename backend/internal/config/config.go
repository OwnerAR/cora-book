package config

import (
	"net/http"
	"os"
	"strconv"
	"time"
)

type Config struct {
	Port                   string
	DatabaseURL            string
	MigrationsPath         string
	RunMigrations          bool
	SessionSecret          string
	SettingsEncryptionKey  []byte
	BootstrapToken         string
	BootstrapAdminEmail    string
	BootstrapAdminPassword string
	BootstrapAdminName     string
	CookieSecure           bool
	CookieSameSite         http.SameSite
	CORSAllowedOrigins     []string
	SessionTTL             time.Duration
	SessionIdle            time.Duration
	LogOTP                 bool
	// Env SMTP fallback
	SMTPHost      string
	SMTPPort      int
	SMTPUsername  string
	SMTPPassword  string
	SMTPFromEmail string
	SMTPFromName  string
	SMTPUseTLS    bool
	OpenAIAPIKey               string
	PublicRegistrationEnabled  bool
	PlatformOrgSlug            string
	SuperAdminBootstrapToken   string
	SuperAdminEmail            string
	SuperAdminPassword         string
	SuperAdminName             string
	MidtransServerKey          string
	MidtransClientKey          string
	MidtransIsProduction       bool
}

func Load() Config {
	initEnvFromFiles()

	migrations := resolveMigrationsPath(os.Getenv("MIGRATIONS_PATH"))
	runMig := os.Getenv("RUN_MIGRATIONS")
	encKey := os.Getenv("SETTINGS_ENCRYPTION_KEY")
	if encKey == "" {
		encKey = os.Getenv("SESSION_SECRET")
	}
	keyBytes := []byte(encKey)
	if len(keyBytes) < 32 {
		padded := make([]byte, 32)
		copy(padded, keyBytes)
		keyBytes = padded
	} else if len(keyBytes) > 32 {
		keyBytes = keyBytes[:32]
	}
	smtpPort, _ := strconv.Atoi(envOr("SMTP_PORT", "587"))
	sessionDays, _ := strconv.Atoi(envOr("SESSION_TTL_DAYS", "7"))
	sessionIdleMin, _ := strconv.Atoi(envOr("SESSION_IDLE_MINUTES", "120"))
	return Config{
		Port:                   envOr("PORT", "8080"),
		DatabaseURL:            envOr("DATABASE_URL", "postgres://qorabook:qorabook@localhost:5432/qorabook?sslmode=disable"),
		MigrationsPath:         migrations,
		RunMigrations:          runMig == "" || runMig == "1" || runMig == "true",
		SessionSecret:          envOr("SESSION_SECRET", "dev-change-me-session-secret-min-32-chars!!"),
		SettingsEncryptionKey:  keyBytes,
		BootstrapToken:         os.Getenv("BOOTSTRAP_TOKEN"),
		BootstrapAdminEmail:    os.Getenv("BOOTSTRAP_ADMIN_EMAIL"),
		BootstrapAdminPassword: os.Getenv("BOOTSTRAP_ADMIN_PASSWORD"),
		BootstrapAdminName:     envOr("BOOTSTRAP_ADMIN_NAME", "Administrator"),
		CookieSecure:           envOr("COOKIE_SECURE", "false") == "true",
		CookieSameSite:         parseCookieSameSite(),
		CORSAllowedOrigins:     parseCORSAllowedOrigins(),
		SessionTTL:             time.Duration(sessionDays) * 24 * time.Hour,
		SessionIdle:            time.Duration(sessionIdleMin) * time.Minute,
		LogOTP:                 envOr("LOG_OTP", "false") == "true",
		SMTPHost:               os.Getenv("SMTP_HOST"),
		SMTPPort:               smtpPort,
		SMTPUsername:           os.Getenv("SMTP_USERNAME"),
		SMTPPassword:           os.Getenv("SMTP_PASSWORD"),
		SMTPFromEmail:          envOr("SMTP_FROM_EMAIL", os.Getenv("SMTP_USERNAME")),
		SMTPFromName:           envOr("SMTP_FROM_NAME", "Qora Book"),
		SMTPUseTLS:             envOr("SMTP_USE_TLS", "true") != "false",
		OpenAIAPIKey:              os.Getenv("OPENAI_API_KEY"),
		PublicRegistrationEnabled: envOr("PUBLIC_REGISTRATION_ENABLED", "false") == "true",
		PlatformOrgSlug:            envOr("PLATFORM_ORG_SLUG", "qora-platform"),
		SuperAdminBootstrapToken:   os.Getenv("SUPER_ADMIN_BOOTSTRAP_TOKEN"),
		SuperAdminEmail:            os.Getenv("SUPER_ADMIN_EMAIL"),
		SuperAdminPassword:         os.Getenv("SUPER_ADMIN_PASSWORD"),
		SuperAdminName:             envOr("SUPER_ADMIN_NAME", "Super Admin"),
		MidtransServerKey:          os.Getenv("MIDTRANS_SERVER_KEY"),
		MidtransClientKey:          os.Getenv("MIDTRANS_CLIENT_KEY"),
		MidtransIsProduction:       envOr("MIDTRANS_IS_PRODUCTION", "false") == "true",
	}
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}