# Auto-installation script for QA Framework (PowerShell)
# Run: .\install.ps1

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "QA Framework - Auto Installation" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Check Node.js
Write-Host "Checking Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    $nodeMajor = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    if ($nodeMajor -lt 20) {
        Write-Host "✗ Node.js version 20+ required. Current: $nodeVersion" -ForegroundColor Red
        exit 1
    }
    Write-Host "✓ Node.js $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Please install Node.js 20+ from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check npm
Write-Host "Checking npm..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version
    Write-Host "✓ npm v$npmVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ npm not found" -ForegroundColor Red
    exit 1
}

# Check Docker (optional)
Write-Host "Checking Docker..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version
    Write-Host "✓ $dockerVersion" -ForegroundColor Green
    $DOCKER_AVAILABLE = $true
} catch {
    Write-Host "⚠ Docker not found (optional, for containerized setup)" -ForegroundColor Yellow
    $DOCKER_AVAILABLE = $false
}

# Create directories
Write-Host ""
Write-Host "Creating directories..." -ForegroundColor Yellow
$directories = @(
    "reports\html",
    "reports\screenshots",
    "reports\videos",
    "data",
    "ml\models",
    "ml\data",
    "tests\visual-baselines"
)

foreach ($dir in $directories) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
}
Write-Host "✓ Directories created" -ForegroundColor Green

# Install npm dependencies
Write-Host ""
Write-Host "Installing npm dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Failed to install dependencies" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Dependencies installed" -ForegroundColor Green

# Install Playwright browsers
Write-Host ""
Write-Host "Installing Playwright browsers..." -ForegroundColor Yellow
npx playwright install --with-deps
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Failed to install Playwright browsers" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Playwright browsers installed" -ForegroundColor Green

# Initialize database
Write-Host ""
Write-Host "Initializing database..." -ForegroundColor Yellow
if (-not (Test-Path "data\test-results.db")) {
    New-Item -ItemType File -Path "data\test-results.db" -Force | Out-Null
}
Write-Host "✓ Database initialized" -ForegroundColor Green

# Create .env file
Write-Host ""
Write-Host "Setting up environment..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "✓ Created .env from .env.example" -ForegroundColor Green
    } else {
        @"
PORT=3000
BASE_URL=http://localhost:3000
DB_PATH=./data/test-results.db
ML_SERVICE_URL=http://localhost:3001
K6_BASE_URL=http://localhost:3000
ARTILLERY_TARGET=http://localhost:3000
"@ | Out-File -FilePath ".env" -Encoding UTF8
        Write-Host "✓ Created .env file" -ForegroundColor Green
    }
} else {
    Write-Host "- .env already exists" -ForegroundColor Blue
}

# Summary
Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "Installation Complete!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Start services: make start or make docker-up" -ForegroundColor White
Write-Host "  2. Run tests: make test" -ForegroundColor White
Write-Host "  3. View dashboard: http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "Available commands:" -ForegroundColor Cyan
Write-Host "  make help     - Show all commands" -ForegroundColor White
Write-Host "  make start    - Start all services" -ForegroundColor White
Write-Host "  make test     - Run tests" -ForegroundColor White
Write-Host "  make logs     - View logs" -ForegroundColor White
Write-Host "  make status   - Check service status" -ForegroundColor White
Write-Host ""

