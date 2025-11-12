#!/bin/bash

# Management script for QA Framework

set -e

show_menu() {
    echo "=========================================="
    echo "QA Framework - Management Menu"
    echo "=========================================="
    echo ""
    echo "1) Start all services"
    echo "2) Stop all services"
    echo "3) Restart services"
    echo "4) View logs"
    echo "5) Run tests"
    echo "6) Check status"
    echo "7) Open dashboard"
    echo "8) View test results"
    echo "9) Clean reports"
    echo "0) Exit"
    echo ""
}

case "$1" in
    start)
        echo "Starting services..."
        docker-compose up -d
        echo "[OK] Services started!"
        ;;
    stop)
        echo "Stopping services..."
        docker-compose down
        echo "[OK] Services stopped!"
        ;;
    restart)
        echo "Restarting services..."
        docker-compose restart
        echo "[OK] Services restarted!"
        ;;
    logs)
        docker-compose logs -f
        ;;
    test)
        echo "Running tests..."
        docker-compose exec playwright npx playwright test
        ;;
    status)
        echo "Service Status:"
        docker-compose ps
        echo ""
        echo "Resource Usage:"
        docker stats --no-stream
        ;;
    dashboard)
        echo "Opening dashboard..."
        if command -v xdg-open &> /dev/null; then
            xdg-open http://localhost:3000
        elif command -v open &> /dev/null; then
            open http://localhost:3000
        else
            echo "Dashboard: http://localhost:3000"
        fi
        ;;
    clean)
        echo "Cleaning reports..."
        rm -rf reports/html/* reports/screenshots/* reports/videos/*
        echo "[OK] Cleaned!"
        ;;
    *)
        while true; do
            show_menu
            read -p "Select option: " choice
            case $choice in
                1) $0 start ;;
                2) $0 stop ;;
                3) $0 restart ;;
                4) $0 logs ;;
                5) $0 test ;;
                6) $0 status ;;
                7) $0 dashboard ;;
                8) ls -lh reports/ ;;
                9) $0 clean ;;
                0) exit 0 ;;
                *) echo "Invalid option" ;;
            esac
            echo ""
            read -p "Press Enter to continue..."
        done
        ;;
esac
