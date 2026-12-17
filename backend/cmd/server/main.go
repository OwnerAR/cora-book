package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/qora-book/qora-book/backend/internal/config"
	"github.com/qora-book/qora-book/backend/internal/handler"
	"github.com/qora-book/qora-book/backend/internal/migrate"
	"github.com/qora-book/qora-book/backend/internal/realtime"
	"github.com/qora-book/qora-book/backend/internal/repository"
	"github.com/qora-book/qora-book/backend/internal/service"
)

var version = "dev"

func main() {
	cfg := config.Load()
	logger := slog.New(slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))

	ctx := context.Background()
	pool, err := repository.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		logger.Error("koneksi database gagal", "err", err)
		os.Exit(1)
	}
	defer pool.Close()

	if cfg.RunMigrations {
		if err := migrate.Up(ctx, pool, cfg.MigrationsPath); err != nil {
			logger.Error("migrasi gagal", "err", err)
			os.Exit(1)
		}
	}

	hub := realtime.NewHub()
	repo := repository.New(pool)
	repo.SetHub(hub)
	authRepo := repository.NewAuth(pool)
	authRepo.SetHub(hub)
	svc := service.New(repo)
	authSvc := service.NewAuthService(authRepo, cfg, logger)
	platformSvc := service.NewPlatformService(authRepo, authSvc, cfg)
	billingSvc := service.NewBillingService(authRepo, authSvc, platformSvc, cfg)
	adminSvc := service.NewAdminService(authRepo, repo, authSvc, billingSvc, cfg)
	invSvc := service.NewInventory(repo)
	asstSvc := service.NewAssistantService(authRepo, authSvc, cfg)
	h := handler.New(svc, authSvc, adminSvc, invSvc, asstSvc, platformSvc, billingSvc, cfg, logger, version)
	h.SetHub(hub)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           h.Router(),
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		logger.Info("server started", "port", cfg.Port, "version", version)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("server error", "err", err)
			os.Exit(1)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Error("shutdown error", "err", err)
	}
}