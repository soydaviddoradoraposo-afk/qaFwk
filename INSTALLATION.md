# Installation Guide

## Quick Setup

### One-Command Installation

```powershell
# Windows
.\install.ps1

# Linux/Mac
bash install.sh
```

### Manual Installation

```powershell
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install --with-deps

# Create directories
mkdir -p reports/html reports/screenshots reports/videos
mkdir -p data ml/models ml/data
```

## Project Location

The project is located at: **C:\tests\IA\**

If you need to move it there:

```powershell
# Run migration script
.\scripts\migrate.ps1
```

## Verify Installation

```powershell
# Check versions
node --version    # Should be 20+
npm --version
npx playwright --version
```

## Start Framework

### Option 1: Docker (Recommended)

```powershell
# Start all services
make start

# Or
docker-compose up -d
```

### Option 2: Local Development

```powershell
# Terminal 1: Start dashboard
npm run dashboard

# Terminal 2: Run tests
npm test
```

## Access Dashboard

Open: **http://localhost:3000**

## Next Steps

1. Read [README.md](./README.md) for overview
2. Check [Unified Testing Guide](./docs/UNIFIED_TESTING_GUIDE.md) for writing tests
3. Review test examples in `src/tests/`

## Troubleshooting

### Permission Issues

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Node.js Not Found

Install Node.js 20+ from: https://nodejs.org/

### Playwright Browsers Not Installing

```powershell
npx playwright install --with-deps chromium firefox webkit
```

### Port Already in Use

Change PORT in `.env` file or stop the service using port 3000

### Database Issues

```powershell
mkdir -p data
touch data/test-results.db
```
