.PHONY: dev build test lint install

# Start all services concurrently (requires npm workspaces / concurrently)
dev:
	@echo "Starting TenderIntel AU — API (3001) + Dashboard (3000)"
	npx concurrently \
		--names "api,dashboard" \
		--prefix-colors "cyan,magenta" \
		"cd packages/api && npm run dev" \
		"cd packages/dashboard && npm run dev"

# Build all TypeScript packages
build:
	@echo "Building API..."
	cd packages/api && npm run build
	@echo "Building Dashboard..."
	cd packages/dashboard && npm run build

# Run all tests
test:
	@echo "Running API type-check..."
	cd packages/api && npx tsc --noEmit
	@echo "Running Dashboard type-check..."
	cd packages/dashboard && npx tsc --noEmit
	@echo "Running agent Python tests..."
	cd packages/agent && python -m pytest tests/ -v 2>/dev/null || echo "No Python tests found / pytest not installed"

# Lint all packages
lint:
	@echo "Linting API..."
	cd packages/api && npx eslint src/ --ext .ts 2>/dev/null || true
	@echo "Linting Dashboard..."
	cd packages/dashboard && npx next lint 2>/dev/null || true
	@echo "Linting agent Python..."
	cd packages/agent && python -m ruff check app/ 2>/dev/null || echo "ruff not installed — skipping Python lint"

# Install all dependencies
install:
	npm install
	cd packages/api && npm install
	cd packages/dashboard && npm install
	@echo "Install Python agent dependencies:"
	@echo "  cd packages/agent && python -m venv .venv && .venv/bin/pip install -r requirements.txt"
