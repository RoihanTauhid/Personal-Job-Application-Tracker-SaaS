package mailer

import (
	"context"
	"crypto/tls"
	"fmt"
	"log/slog"
	"net/smtp"
	"strings"

	"personal-job-tracker/internal/config"
)

type Mailer interface {
	SendVerificationOTP(ctx context.Context, toEmail, fullName, code string, ttlMinutes int) error
}

type smtpMailer struct {
	cfg *config.Config
	log *slog.Logger
}

func NewMailer(cfg *config.Config, log *slog.Logger) Mailer {
	return &smtpMailer{cfg: cfg, log: log}
}

func (m *smtpMailer) isSMTPConfigured() bool {
	return strings.TrimSpace(m.cfg.SMTPHost) != "" &&
		strings.TrimSpace(m.cfg.SMTPUsername) != "" &&
		strings.TrimSpace(m.cfg.SMTPPassword) != ""
}

func (m *smtpMailer) SendVerificationOTP(_ context.Context, toEmail, fullName, code string, ttlMinutes int) error {
	if !m.isSMTPConfigured() {
		if m.cfg.AppEnv == "production" {
			return fmt.Errorf("SMTP configuration is required in production to send verification OTP")
		}
		m.log.Info("[DEV EMAIL OTP] SMTP belum dikonfigurasi; kode OTP ditampilkan di log server",
			"to_email", toEmail,
			"otp_code", code,
			"expires_in_minutes", ttlMinutes,
		)
		return nil
	}

	fromEmail := strings.TrimSpace(m.cfg.SMTPFromEmail)
	if fromEmail == "" {
		fromEmail = strings.TrimSpace(m.cfg.SMTPUsername)
	}
	fromName := strings.TrimSpace(m.cfg.SMTPFromName)
	if fromName == "" {
		fromName = "Jejak Karir"
	}

	subject := fmt.Sprintf("Kode Verifikasi Jejak Karir: %s", code)
	body := fmt.Sprintf(
		"Halo %s,\r\n\r\n"+
			"Terima kasih telah mendaftar di Jejak Karir.\r\n"+
			"Masukkan kode OTP berikut untuk memverifikasi alamat email Anda:\r\n\r\n"+
			"    %s\r\n\r\n"+
			"Kode ini berlaku selama %d menit dan hanya dapat digunakan satu kali.\r\n"+
			"Jika Anda tidak merasa mendaftar, abaikan email ini.\r\n\r\n"+
			"Salam,\r\nTim Jejak Karir\r\n",
		fullName, code, ttlMinutes,
	)

	msg := strings.Join([]string{
		fmt.Sprintf("From: %s <%s>", fromName, fromEmail),
		fmt.Sprintf("To: %s", toEmail),
		fmt.Sprintf("Subject: %s", subject),
		"MIME-Version: 1.0",
		"Content-Type: text/plain; charset=UTF-8",
		"",
		body,
	}, "\r\n")

	addr := fmt.Sprintf("%s:%d", m.cfg.SMTPHost, m.cfg.SMTPPort)
	auth := smtp.PlainAuth("", m.cfg.SMTPUsername, m.cfg.SMTPPassword, m.cfg.SMTPHost)

	if m.cfg.SMTPPort == 465 {
		conn, err := tls.Dial("tcp", addr, &tls.Config{
			ServerName: m.cfg.SMTPHost,
			MinVersion: tls.VersionTLS12,
		})
		if err != nil {
			return fmt.Errorf("dial smtps: %w", err)
		}
		client, err := smtp.NewClient(conn, m.cfg.SMTPHost)
		if err != nil {
			_ = conn.Close()
			return fmt.Errorf("smtp client: %w", err)
		}
		defer func() { _ = client.Quit() }()

		if err := client.Auth(auth); err != nil {
			return fmt.Errorf("smtp auth: %w", err)
		}
		if err := client.Mail(fromEmail); err != nil {
			return fmt.Errorf("smtp mail from: %w", err)
		}
		if err := client.Rcpt(toEmail); err != nil {
			return fmt.Errorf("smtp rcpt: %w", err)
		}
		w, err := client.Data()
		if err != nil {
			return fmt.Errorf("smtp data: %w", err)
		}
		if _, err := w.Write([]byte(msg)); err != nil {
			_ = w.Close()
			return fmt.Errorf("smtp write: %w", err)
		}
		return w.Close()
	}

	if err := smtp.SendMail(addr, auth, fromEmail, []string{toEmail}, []byte(msg)); err != nil {
		return fmt.Errorf("send mail: %w", err)
	}
	return nil
}
