package model

import "time"

type User struct {
	ID               string    `json:"id"`
	Name             string    `json:"nama"`
	Email            string    `json:"email"`
	Phone            string    `json:"nomorHp"`
	Role             string    `json:"role"`
	OrganizationID   string    `json:"organizationId"`
	OrganizationName string    `json:"organizationName,omitempty"`
	OrganizationSlug string    `json:"organizationSlug,omitempty"`
	CabangID         string    `json:"cabangId"`
	CabangName       string    `json:"cabangName,omitempty"`
	CabangIds        []string  `json:"cabangIds,omitempty"`
	CabangOptions    []Branch  `json:"cabangOptions,omitempty"`
	IsActive         bool      `json:"isActive"`
	CreatedAt        time.Time `json:"createdAt,omitempty"`
}

type Branch struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type FirebaseClientConfig struct {
	Enabled           bool   `json:"enabled"`
	APIKey            string `json:"apiKey,omitempty"`
	AuthDomain        string `json:"authDomain,omitempty"`
	ProjectID         string `json:"projectId,omitempty"`
	AppID             string `json:"appId,omitempty"`
	MeasurementID     string `json:"measurementId,omitempty"`
	MessagingSenderID string `json:"messagingSenderId,omitempty"`
}

type AuthConfig struct {
	EmailOtpRequired          bool                  `json:"emailOtpRequired"`
	SmtpConfigured            bool                  `json:"smtpConfigured"`
	PublicRegistrationEnabled bool                  `json:"publicRegistrationEnabled"`
	FirebaseApp               *FirebaseClientConfig `json:"firebaseApp,omitempty"`
	FirebaseLanding           *FirebaseClientConfig `json:"firebaseLanding,omitempty"`
}

type InvitationPreview struct {
	Email            string `json:"email"`
	OrganizationName string `json:"organizationName"`
	OrganizationSlug string `json:"organizationSlug"`
	Role             string `json:"role"`
	Expired          bool   `json:"expired"`
	Accepted         bool   `json:"accepted"`
}

type LoginResult struct {
	OtpRequired bool   `json:"otpRequired"`
	Email       string `json:"email,omitempty"`
}

type SMTPSettings struct {
	Host      string `json:"host"`
	Port      int    `json:"port"`
	Username  string `json:"username"`
	Password  string `json:"password,omitempty"`
	FromEmail string `json:"fromEmail"`
	FromName  string `json:"fromName"`
	UseTLS    bool   `json:"useTls"`
}

type SMTPSettingsPublic struct {
	Host       string `json:"host"`
	Port       int    `json:"port"`
	Username   string `json:"username"`
	HasPassword bool  `json:"hasPassword"`
	FromEmail  string `json:"fromEmail"`
	FromName   string `json:"fromName"`
	UseTLS     bool   `json:"useTls"`
}

type SecuritySettings struct {
	EmailOtpRequired bool `json:"emailOtpRequired"`
}

type GeneralSettings struct {
	ReportTimezone string `json:"reportTimezone"`
}

type AssistantSettings struct {
	Enabled bool   `json:"enabled"`
	APIKey  string `json:"apiKey,omitempty"`
	Model   string `json:"model"`
}

type AssistantSettingsPublic struct {
	Enabled    bool   `json:"enabled"`
	HasAPIKey  bool   `json:"hasApiKey"`
	Model      string `json:"model"`
}

type AssistantStatus struct {
	Enabled bool `json:"enabled"`
}

type AssistantChatMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type AssistantChatRequest struct {
	Messages []AssistantChatMessage `json:"messages"`
}

type AssistantChatResponse struct {
	Reply string `json:"reply"`
}