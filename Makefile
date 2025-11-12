.PHONY: help install setup start stop restart logs test clean build docker-build docker-up docker-down docker-logs docker-restart health status

# Colors for output
BLUE := \033[0;34m
GREEN := \033[0;32m
YELLOW := \033[0;33m
RED := \033[0;31m
NC := \033[0m # No Color

# Default target
.DEFAULT_GOAL := help

help: ## Show this help message
	@echo "$(BLUE)QA Framework - Available Commands$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}'
	@echo ""

install: ## Install all dependencies (Node.js, Playwright browsers)
	@echo "$(YELLOW)Installing dependencies...$(NC)"
	@npm install
	@echo "$(YELLOW)Installing Playwright browsers...$(NC)"
	@npx playwright install --with-deps
	@echo "$(GREEN)✓ Installation complete!$(NC)"

setup: install ## Setup project (install + create directories)
	@echo "$(YELLOW)Setting up project structure...$(NC)"
	@mkdir -p reports/html reports/screenshots reports/videos
	@mkdir -p data src/ml/models src/ml/data
	@mkdir -p src/tests/visual-baselines
	@touch data/test-results.db
	@if [ ! -f .env ]; then cp .env.example .env 2>/dev/null || echo "PORT=3000\nBASE_URL=http://localhost:3000\nDB_PATH=./data/test-results.db" > .env; fi
	@echo "$(GREEN)✓ Setup complete!$(NC)"

start: docker-up ## Start all services (Docker)
	@echo "$(GREEN)✓ All services started!$(NC)"
	@echo "$(BLUE)Dashboard: http://localhost:3000$(NC)"

stop: docker-down ## Stop all services

restart: stop start ## Restart all services

docker-build: ## Build Docker images
	@echo "$(YELLOW)Building Docker images...$(NC)"
	@docker-compose build
	@echo "$(GREEN)✓ Docker images built!$(NC)"

docker-up: ## Start Docker services
	@echo "$(YELLOW)Starting Docker services...$(NC)"
	@docker-compose up -d
	@echo "$(YELLOW)Waiting for services to be ready...$(NC)"
	@sleep 5
	@$(MAKE) health
	@echo "$(GREEN)✓ Services started!$(NC)"

docker-down: ## Stop Docker services
	@echo "$(YELLOW)Stopping Docker services...$(NC)"
	@docker-compose down
	@echo "$(GREEN)✓ Services stopped!$(NC)"

docker-restart: docker-down docker-up ## Restart Docker services

docker-logs: ## Show Docker logs (follow mode)
	@docker-compose logs -f

docker-logs-all: ## Show all Docker logs
	@docker-compose logs

logs-dashboard: ## Show dashboard logs
	@docker-compose logs -f dashboard

logs-tests: ## Show test runner logs
	@docker-compose logs -f playwright

logs-ml: ## Show ML service logs
	@docker-compose logs -f ml-service

health: ## Check service health
	@echo "$(YELLOW)Checking service health...$(NC)"
	@curl -s http://localhost:3000/api/health > /dev/null && echo "$(GREEN)✓ Dashboard: OK$(NC)" || echo "$(RED)✗ Dashboard: Not responding$(NC)"
	@docker-compose ps

status: ## Show service status
	@echo "$(BLUE)Service Status:$(NC)"
	@docker-compose ps
	@echo ""
	@echo "$(BLUE)Resource Usage:$(NC)"
	@docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}" 2>/dev/null || echo "Docker stats not available"

test: ## Run all tests
	@echo "$(YELLOW)Running tests...$(NC)"
	@npx playwright test
	@echo "$(GREEN)✓ Tests completed!$(NC)"

test-ui: ## Run tests in UI mode
	@npx playwright test --ui

test-headed: ## Run tests in headed mode
	@npx playwright test --headed

test-debug: ## Run tests in debug mode
	@npx playwright test --debug

test-accessibility: ## Run accessibility tests only
	@npx playwright test --grep @accessibility

test-performance: ## Run performance tests only
	@npx playwright test --grep @performance

test-watch: ## Run tests in watch mode
	@npx playwright test --ui

perf-k6: ## Run K6 performance tests
	@k6 run config/k6.js

perf-artillery: ## Run Artillery performance tests
	@artillery run config/artillery.yml

perf-combined: ## Run combined performance tests
	@node scripts/combined-performance.js

ml-train: ## Train ML model
	@node ml/train-model.js

clean: ## Clean generated files
	@echo "$(YELLOW)Cleaning generated files...$(NC)"
	@rm -rf reports/html/* reports/screenshots/* reports/videos/*
	@rm -rf node_modules/.cache
	@rm -rf test-results
	@rm -rf playwright-report
	@echo "$(GREEN)✓ Cleaned!$(NC)"

clean-all: clean ## Clean everything including node_modules
	@echo "$(YELLOW)Cleaning all files...$(NC)"
	@rm -rf node_modules
	@rm -rf .playwright
	@echo "$(GREEN)✓ All cleaned!$(NC)"

build: docker-build ## Build project

shell-dashboard: ## Open shell in dashboard container
	@docker-compose exec dashboard sh

shell-tests: ## Open shell in test container
	@docker-compose exec playwright sh

shell-ml: ## Open shell in ML service container
	@docker-compose exec ml-service sh

# Windows PowerShell compatibility
ifeq ($(OS),Windows_NT)
    SHELL := powershell.exe
    .SHELLFLAGS := -NoProfile -ExecutionPolicy Bypass -Command
    RM := Remove-Item -Recurse -Force
    MKDIR := New-Item -ItemType Directory -Force
    TOUCH := New-Item -ItemType File -Force
endif

