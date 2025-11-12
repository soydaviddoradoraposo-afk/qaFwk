# Management script for QA Framework (PowerShell)

param(
    [Parameter(Position=0)]
    [string]$Action = "menu"
)

function Show-Menu {
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host "QA Framework - Management Menu" -ForegroundColor Cyan
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1) Start all services" -ForegroundColor Green
    Write-Host "2) Stop all services" -ForegroundColor Green
    Write-Host "3) Restart services" -ForegroundColor Green
    Write-Host "4) View logs" -ForegroundColor Green
    Write-Host "5) Run tests" -ForegroundColor Green
    Write-Host "6) Check status" -ForegroundColor Green
    Write-Host "7) Open dashboard" -ForegroundColor Green
    Write-Host "8) View test results" -ForegroundColor Green
    Write-Host "9) Clean reports" -ForegroundColor Green
    Write-Host "0) Exit" -ForegroundColor Green
    Write-Host ""
}

switch ($Action) {
    "start" {
        Write-Host "Starting services..." -ForegroundColor Yellow
        docker-compose up -d
        Write-Host "[OK] Services started!" -ForegroundColor Green
    }
    "stop" {
        Write-Host "Stopping services..." -ForegroundColor Yellow
        docker-compose down
        Write-Host "[OK] Services stopped!" -ForegroundColor Green
    }
    "restart" {
        Write-Host "Restarting services..." -ForegroundColor Yellow
        docker-compose restart
        Write-Host "[OK] Services restarted!" -ForegroundColor Green
    }
    "logs" {
        docker-compose logs -f
    }
    "test" {
        Write-Host "Running tests..." -ForegroundColor Yellow
        docker-compose exec playwright npx playwright test
    }
    "status" {
        Write-Host "Service Status:" -ForegroundColor Cyan
        docker-compose ps
        Write-Host ""
        Write-Host "Resource Usage:" -ForegroundColor Cyan
        docker stats --no-stream
    }
    "dashboard" {
        Write-Host "Opening dashboard..." -ForegroundColor Cyan
        Start-Process "http://localhost:3000"
    }
    "clean" {
        Write-Host "Cleaning reports..." -ForegroundColor Yellow
        Remove-Item -Path "reports\html\*", "reports\screenshots\*", "reports\videos\*" -Force -ErrorAction SilentlyContinue
        Write-Host "[OK] Cleaned!" -ForegroundColor Green
    }
    "menu" {
        while ($true) {
            Clear-Host
            Show-Menu
            $choice = Read-Host "Select option"
            switch ($choice) {
                "1" { & $PSCommandPath start }
                "2" { & $PSCommandPath stop }
                "3" { & $PSCommandPath restart }
                "4" { & $PSCommandPath logs }
                "5" { & $PSCommandPath test }
                "6" { & $PSCommandPath status }
                "7" { & $PSCommandPath dashboard }
                "8" { Get-ChildItem reports -Recurse | Format-Table }
                "9" { & $PSCommandPath clean }
                "0" { exit 0 }
                default { Write-Host "Invalid option" -ForegroundColor Red }
            }
            Write-Host ""
            Read-Host "Press Enter to continue"
        }
    }
    default {
        Write-Host "Unknown action: $Action" -ForegroundColor Red
        Write-Host "Use: .\manage.ps1 [start|stop|restart|logs|test|status|dashboard|clean|menu]"
    }
}
