#!/bin/bash

# Auto-installation script for QA Framework
# Works on Linux, Mac, and Windows (Git Bash/WSL)

set -e

echo "=========================================="
echo "QA Framework - Auto Installation"
echo "=========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check Node.js
echo -e "${YELLOW}Checking Node.js...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js not found. Please install Node.js 20+ from https://nodejs.org/${NC}"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo -e "${RED}✗ Node.js version 20+ required. Current: $(node -v)${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js $(node -v)${NC}"

# Check npm
echo -e "${YELLOW}Checking npm...${NC}"
if ! command -v npm &> /dev/null; then
    echo -e "${RED}✗ npm not found${NC}"
    exit 1
fi
echo -e "${GREEN}✓ npm $(npm -v)${NC}"

# Check Docker (optional)
echo -e "${YELLOW}Checking Docker...${NC}"
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✓ Docker $(docker --version)${NC}"
    DOCKER_AVAILABLE=true
else
    echo -e "${YELLOW}⚠ Docker not found (optional, for containerized setup)${NC}"
    DOCKER_AVAILABLE=false
fi

# Create directories
echo ""
echo -e "${YELLOW}Creating directories...${NC}"
mkdir -p reports/html reports/screenshots reports/videos
mkdir -p data ml/models ml/data
mkdir -p tests/visual-baselines
echo -e "${GREEN}✓ Directories created${NC}"

# Install npm dependencies
echo ""
echo -e "${YELLOW}Installing npm dependencies...${NC}"
npm install
echo -e "${GREEN}✓ Dependencies installed${NC}"

# Install Playwright browsers
echo ""
echo -e "${YELLOW}Installing Playwright browsers...${NC}"
npx playwright install --with-deps
echo -e "${GREEN}✓ Playwright browsers installed${NC}"

# Initialize database
echo ""
echo -e "${YELLOW}Initializing database...${NC}"
touch data/test-results.db
echo -e "${GREEN}✓ Database initialized${NC}"

# Create .env file
echo ""
echo -e "${YELLOW}Setting up environment...${NC}"
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo -e "${GREEN}✓ Created .env from .env.example${NC}"
    else
        cat > .env << EOF
PORT=3000
BASE_URL=http://localhost:3000
DB_PATH=./data/test-results.db
ML_SERVICE_URL=http://localhost:3001
K6_BASE_URL=http://localhost:3000
ARTILLERY_TARGET=http://localhost:3000
EOF
        echo -e "${GREEN}✓ Created .env file${NC}"
    fi
else
    echo -e "${BLUE}- .env already exists${NC}"
fi

# Summary
echo ""
echo -e "${GREEN}=========================================="
echo -e "Installation Complete!"
echo -e "==========================================${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo -e "  ${YELLOW}1.${NC} Start services: ${GREEN}make start${NC} or ${GREEN}make docker-up${NC}"
echo -e "  ${YELLOW}2.${NC} Run tests: ${GREEN}make test${NC}"
echo -e "  ${YELLOW}3.${NC} View dashboard: ${BLUE}http://localhost:3000${NC}"
echo ""
echo -e "${BLUE}Available commands:${NC}"
echo -e "  ${GREEN}make help${NC}     - Show all commands"
echo -e "  ${GREEN}make start${NC}    - Start all services"
echo -e "  ${GREEN}make test${NC}     - Run tests"
echo -e "  ${GREEN}make logs${NC}     - View logs"
echo -e "  ${GREEN}make status${NC}   - Check service status"
echo ""

