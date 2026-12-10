SHELL := /bin/bash
ENV_FILE ?= .env.local
COMPOSE := docker compose --env-file $(ENV_FILE)
BASE_URL ?= http://localhost:8088

.PHONY: up down logs verify-local frontend-check backend-check load
up:
	$(COMPOSE) up -d --build --wait

down:
	$(COMPOSE) down

logs:
	$(COMPOSE) logs -f --tail=100

verify-local:
	bash scripts/verify-deploy.sh $(BASE_URL)

frontend-check:
	cd apps/frontend && npm ci && npm run lint && npm test && npm run build

backend-check:
	cd apps/backend && bash mvnw -B -ntp verify

load:
	k6 run -e BASE_URL=$(BASE_URL) scripts/load/status.js
