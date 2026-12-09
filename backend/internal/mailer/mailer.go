package mailer

import (
	"crypto/tls"
	"fmt"
	"net/smtp"
	"strings"
)

type Config struct {
	Host      string
	Port      int
	Username  string
	Password  string
	FromEmail string
	FromName  string
	UseTLS    bool
}

func (c Config) Valid() bool {
	return c.Host != "" && c.Port > 0 && c.FromEmail != ""
}

func Send(cfg Config, to, subject, body string) error {
	if !cfg.Valid() {
		return fmt.Errorf("konfigurasi SMTP tidak lengkap")
	}
	from := cfg.FromEmail
	if cfg.FromName != "" {
		from = fmt.Sprintf("%s <%s>", cfg.FromName, cfg.FromEmail)
	}
	msg := strings.Join([]string{
		"From: " + from,
		"To: " + to,
		"Subject: " + subject,
		"MIME-Version: 1.0",
		"Content-Type: text/plain; charset=UTF-8",
		"",
		body,
	}, "\r\n")

	addr := fmt.Sprintf("%s:%d", cfg.Host, cfg.Port)
	auth := smtp.PlainAuth("", cfg.Username, cfg.Password, cfg.Host)

	if cfg.UseTLS && cfg.Port == 465 {
		return sendTLS(addr, cfg.Host, auth, cfg.FromEmail, []string{to}, []byte(msg))
	}

	return smtp.SendMail(addr, auth, cfg.FromEmail, []string{to}, []byte(msg))
}

func sendTLS(addr, host string, auth smtp.Auth, from string, to []string, msg []byte) error {
	conn, err := tls.Dial("tcp", addr, &tls.Config{ServerName: host})
	if err != nil {
		return err
	}
	client, err := smtp.NewClient(conn, host)
	if err != nil {
		return err
	}
	defer client.Close()
	if auth != nil {
		if err := client.Auth(auth); err != nil {
			return err
		}
	}
	if err := client.Mail(from); err != nil {
		return err
	}
	for _, rcpt := range to {
		if err := client.Rcpt(rcpt); err != nil {
			return err
		}
	}
	w, err := client.Data()
	if err != nil {
		return err
	}
	if _, err := w.Write(msg); err != nil {
		return err
	}
	if err := w.Close(); err != nil {
		return err
	}
	return client.Quit()
}

func SendOTP(cfg Config, to, code string) error {
	body := fmt.Sprintf(`Halo,

Kode verifikasi login Qora Book Anda: %s

Kode berlaku 10 menit. Jangan bagikan kode ini.

— Qora Book`, code)
	return Send(cfg, to, "Kode login Qora Book", body)
}

func SendTest(cfg Config, to string) error {
	return Send(cfg, to, "Tes SMTP Qora Book", "Email uji dari Qora Book berhasil terkirim.")
}

func SendWelcomeCredentials(cfg Config, to, nama, password string) error {
	nama = strings.TrimSpace(nama)
	if nama == "" {
		nama = "rekan"
	}
	body := fmt.Sprintf(`Halo %s,

Admin Qora Book membuat akun untuk Anda.

Email login: %s
Password awal: %s

Segera masuk lalu buka menu profil (ikon kanan atas → Info akun) untuk ganti password.

Jangan bagikan password ini.

— Qora Book`, nama, to, password)
	return Send(cfg, to, "Akun Qora Book Anda", body)
}
