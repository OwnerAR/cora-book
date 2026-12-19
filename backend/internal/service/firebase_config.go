package service

import (
	"context"
	"strings"

	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/qora-book/qora-book/backend/internal/repository"
)

const (
	keyFirebaseEnabled             = "firebase_enabled"
	keyFirebaseAPIKey              = "firebase_api_key"
	keyFirebaseAuthDomain          = "firebase_auth_domain"
	keyFirebaseProjectID           = "firebase_project_id"
	keyFirebaseMessagingSenderID   = "firebase_messaging_sender_id"
	keyFirebaseWebAppID            = "firebase_web_app_id"
	keyFirebaseWebMeasurementID    = "firebase_web_measurement_id"
	keyFirebaseLandingAppID        = "firebase_landing_app_id"
	keyFirebaseLandingMeasurementID = "firebase_landing_measurement_id"
	keyFirebaseServiceAccountEnc   = "firebase_service_account_enc"
)

func firebaseEnabledFrom(ctx context.Context, repo *repository.AuthRepository) bool {
	v, _ := repo.GetSetting(ctx, keyFirebaseEnabled)
	return v == "true"
}

func firebaseSharedFromDB(ctx context.Context, repo *repository.AuthRepository) (apiKey, authDomain, projectID, messagingSenderID string) {
	apiKey, _ = repo.GetSetting(ctx, keyFirebaseAPIKey)
	authDomain, _ = repo.GetSetting(ctx, keyFirebaseAuthDomain)
	projectID, _ = repo.GetSetting(ctx, keyFirebaseProjectID)
	messagingSenderID, _ = repo.GetSetting(ctx, keyFirebaseMessagingSenderID)
	return apiKey, authDomain, projectID, messagingSenderID
}

func buildFirebaseClientConfig(
	globalOn bool,
	apiKey, authDomain, projectID, appID, measurementID, messagingSenderID string,
) *model.FirebaseClientConfig {
	if !globalOn {
		return nil
	}
	apiKey = strings.TrimSpace(apiKey)
	authDomain = strings.TrimSpace(authDomain)
	projectID = strings.TrimSpace(projectID)
	appID = strings.TrimSpace(appID)
	measurementID = strings.TrimSpace(measurementID)
	if apiKey == "" || projectID == "" || appID == "" || measurementID == "" {
		return nil
	}
	return &model.FirebaseClientConfig{
		Enabled:           true,
		APIKey:            apiKey,
		AuthDomain:        authDomain,
		ProjectID:         projectID,
		AppID:             appID,
		MeasurementID:     measurementID,
		MessagingSenderID: strings.TrimSpace(messagingSenderID),
	}
}

func FirebaseConfigsFromDB(ctx context.Context, repo *repository.AuthRepository) (*model.FirebaseClientConfig, *model.FirebaseClientConfig) {
	globalOn := firebaseEnabledFrom(ctx, repo)
	apiKey, authDomain, projectID, messagingSenderID := firebaseSharedFromDB(ctx, repo)
	webAppID, _ := repo.GetSetting(ctx, keyFirebaseWebAppID)
	webMeas, _ := repo.GetSetting(ctx, keyFirebaseWebMeasurementID)
	landAppID, _ := repo.GetSetting(ctx, keyFirebaseLandingAppID)
	landMeas, _ := repo.GetSetting(ctx, keyFirebaseLandingMeasurementID)
	app := buildFirebaseClientConfig(globalOn, apiKey, authDomain, projectID, webAppID, webMeas, messagingSenderID)
	landing := buildFirebaseClientConfig(globalOn, apiKey, authDomain, projectID, landAppID, landMeas, messagingSenderID)
	return app, landing
}