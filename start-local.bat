@echo off
chcp 65001 > nul
cd /d "%~dp0"

echo ========================================
echo          LoxAI - Yerel Baslatma
echo ========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [HATA] Node.js bulunamadi. Node.js 22 veya uzerini kur: https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/2] Gerekli paketler kuruluyor. Bu islem internet hizina gore surebilir...
  call npm ci
  if errorlevel 1 (
    echo.
    echo [HATA] Paket kurulumu basarisiz oldu. Internet baglantisini kontrol edip tekrar dene.
    pause
    exit /b 1
  )
)

 echo [2/2] LoxAI baslatiliyor...
start "" /b cmd /c "timeout /t 3 /nobreak ^>nul ^& start http://localhost:5173"
call npm run dev -- --host 127.0.0.1
pause
