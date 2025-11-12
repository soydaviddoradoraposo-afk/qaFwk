# Migration script to move files to new structure

$ErrorActionPreference = "Continue"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "QA Framework - Migration Script" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Create new directories
Write-Host "Creating new directory structure..." -ForegroundColor Yellow
$directories = @(
    "src",
    "src\config",
    "src\dashboard",
    "src\dashboard\public",
    "src\ml",
    "src\scripts",
    "src\tests",
    "docker"
)

foreach ($dir in $directories) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
        Write-Host "  [OK] Created: $dir" -ForegroundColor Green
    }
}

# Move files
Write-Host ""
Write-Host "Moving files..." -ForegroundColor Yellow

# Move config files
if (Test-Path "config") {
    Get-ChildItem "config" -File | ForEach-Object {
        $dest = Join-Path "src\config" $_.Name
        if (-not (Test-Path $dest)) {
            Move-Item $_.FullName $dest -Force
            Write-Host "  [OK] Moved: config\$($_.Name) -> src\config\$($_.Name)" -ForegroundColor Green
        }
    }
    # Remove empty config directory
    try {
        $remaining = Get-ChildItem "config" -ErrorAction SilentlyContinue
        if ($null -eq $remaining -or $remaining.Count -eq 0) {
            Remove-Item "config" -Force -ErrorAction SilentlyContinue
        }
    } catch {
        # Ignore errors
    }
}

# Move dashboard
if (Test-Path "dashboard") {
    $dashboardPath = (Resolve-Path "dashboard").Path
    Get-ChildItem "dashboard" -Recurse | ForEach-Object {
        $relativePath = $_.FullName.Substring($dashboardPath.Length + 1)
        $dest = Join-Path "src\dashboard" $relativePath
        $destDir = Split-Path $dest -Parent
        
        if (-not (Test-Path $destDir)) {
            New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        
        if (-not (Test-Path $dest)) {
            Move-Item $_.FullName $dest -Force
            Write-Host "  [OK] Moved: dashboard\$relativePath -> src\dashboard\$relativePath" -ForegroundColor Green
        }
    }
    # Remove empty dashboard directory
    try {
        $remaining = Get-ChildItem "dashboard" -ErrorAction SilentlyContinue
        if ($null -eq $remaining -or $remaining.Count -eq 0) {
            Remove-Item "dashboard" -Force -ErrorAction SilentlyContinue
        }
    } catch {
        # Ignore errors
    }
}

# Move ML
if (Test-Path "ml") {
    $mlPath = (Resolve-Path "ml").Path
    Get-ChildItem "ml" -Recurse | ForEach-Object {
        $relativePath = $_.FullName.Substring($mlPath.Length + 1)
        $dest = Join-Path "src\ml" $relativePath
        $destDir = Split-Path $dest -Parent
        
        if (-not (Test-Path $destDir)) {
            New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        
        if (-not (Test-Path $dest)) {
            Move-Item $_.FullName $dest -Force
            Write-Host "  [OK] Moved: ml\$relativePath -> src\ml\$relativePath" -ForegroundColor Green
        }
    }
    # Remove empty ml directory
    try {
        $remaining = Get-ChildItem "ml" -ErrorAction SilentlyContinue
        if ($null -eq $remaining -or $remaining.Count -eq 0) {
            Remove-Item "ml" -Force -ErrorAction SilentlyContinue
        }
    } catch {
        # Ignore errors
    }
}

# Move scripts (except migration scripts)
if (Test-Path "scripts") {
    Get-ChildItem "scripts" -File | Where-Object { $_.Name -notlike "migrate*" } | ForEach-Object {
        $dest = Join-Path "src\scripts" $_.Name
        if (-not (Test-Path $dest)) {
            Move-Item $_.FullName $dest -Force
            Write-Host "  [OK] Moved: scripts\$($_.Name) -> src\scripts\$($_.Name)" -ForegroundColor Green
        }
    }
}

# Move tests
if (Test-Path "tests") {
    $testsPath = (Resolve-Path "tests").Path
    Get-ChildItem "tests" -Recurse | ForEach-Object {
        $relativePath = $_.FullName.Substring($testsPath.Length + 1)
        $dest = Join-Path "src\tests" $relativePath
        $destDir = Split-Path $dest -Parent
        
        if (-not (Test-Path $destDir)) {
            New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        
        if (-not (Test-Path $dest)) {
            Move-Item $_.FullName $dest -Force
            Write-Host "  [OK] Moved: tests\$relativePath -> src\tests\$relativePath" -ForegroundColor Green
        }
    }
    # Remove empty tests directory
    try {
        $remaining = Get-ChildItem "tests" -ErrorAction SilentlyContinue
        if ($null -eq $remaining -or $remaining.Count -eq 0) {
            Remove-Item "tests" -Force -ErrorAction SilentlyContinue
        }
    } catch {
        # Ignore errors
    }
}

# Move Dockerfiles
Get-ChildItem -Path . -Filter "Dockerfile.*" -ErrorAction SilentlyContinue | ForEach-Object {
    $dest = Join-Path "docker" $_.Name
    if (-not (Test-Path $dest)) {
        Move-Item $_.FullName $dest -Force
        Write-Host "  [OK] Moved: $($_.Name) -> docker\$($_.Name)" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "Migration Complete!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Review the new structure" -ForegroundColor White
Write-Host "  2. Run: make install" -ForegroundColor White
Write-Host "  3. Run: make docker-build" -ForegroundColor White
Write-Host "  4. Run: make start" -ForegroundColor White
Write-Host ""
