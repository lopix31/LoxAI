@echo off
chcp 65001 >nul
title LoxAI Launcher
cd /d "%~dp0"

echo ========================================
echo   LoxAI baslatiliyor...
echo ========================================
echo.

where npm >nul 2>nul
if errorlevel 1 (
  echo [HATA] Node.js / npm bulunamadi.
  echo Lutfen https://nodejs.org adresinden Node.js kurup tekrar deneyin.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Bagimliliklar bulunamadi, npm install calistiriliyor...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo [HATA] npm install basarisiz oldu.
    pause
    exit /b 1
  )
)

echo Sunucu hazir oldugunda tarayici otomatik acilacak: http://localhost:5173
echo Kapatmak icin bu pencerede Ctrl+C basin.
echo.

start "" /min powershell -NoProfile -Command "for($i=0;$i -lt 40;$i++){ try{ $c=New-Object Net.Sockets.TcpClient('127.0.0.1',5173); $c.Close(); Start-Process 'http://localhost:5173'; exit }catch{ Start-Sleep -Milliseconds 500 } }"

call npm run dev -- --port 5173

if errorlevel 1 (
  echo.
  echo [HATA] LoxAI sunucusu beklenmedik sekilde kapandi.
  pause
)
