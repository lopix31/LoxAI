
@echo off
chcp 65001 > nul
title LoxAI - GitHub Deploy

echo ========================================================
echo       LoxAI Web - GitHub'a Yukleniyor
echo ========================================================
echo.

cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\Programs\MinGit\cmd;%PATH%"

echo [1/6] Node.js ve npm kontrol ediliyor...
where node >nul 2>&1
if errorlevel 1 (
    echo [HATA] Node.js bulunamadi. Node.js LTS surumunu kurup tekrar deneyin.
    goto hata
)
where npm >nul 2>&1
if errorlevel 1 (
    echo [HATA] npm bulunamadi. Node.js kurulumunu kontrol edin.
    goto hata
)

echo.
echo [2/6] Proje bagimliliklari kontrol ediliyor...
if not exist "node_modules\.bin\tsc.cmd" (
    echo TypeScript veya diger bagimliliklar eksik. npm ci calistiriliyor...
    call npm ci
    if errorlevel 1 (
        echo [HATA] Bagimliliklar kurulamadi. Internet baglantisini ve package-lock.json dosyasini kontrol edin.
        goto hata
    )
)

echo.
echo [3/6] Uretim derlemesi yapiliyor...
call npm run build
if errorlevel 1 goto hata

echo.
echo [4/6] Git kullanici bilgileri ayarlaniyor...

git config --global user.name "lopix31"
git config --global user.email "lopix037@gmail.com"

echo.
echo [5/6] Git deposu ve remote ayarlaniyor...

if not exist ".git" (
    git init
    if errorlevel 1 goto hata
)

git branch -M main

git remote get-url origin > nul 2>&1
if errorlevel 1 (
    git remote add origin https://github.com/lopix31/LoxAI.git
) else (
    git remote set-url origin https://github.com/lopix31/LoxAI.git
)

echo.
echo [6/6] Degisiklikler kaydediliyor ve GitHub'a gonderiliyor...

git add -A
if errorlevel 1 goto hata

git diff --cached --quiet
if errorlevel 1 (
    git commit -m "chore: update LoxAI"
    if errorlevel 1 goto hata
) else (
    echo Kaydedilecek yeni degisiklik yok.
)

echo.
echo GitHub'a gonderiliyor...

git push -u origin main
if errorlevel 1 goto hata

echo.
echo ========================================================
echo   BASARILI! LoxAI GitHub'a yuklendi.
echo   https://lopix31.github.io/LoxAI/
echo ========================================================
pause
exit /b 0

:hata
echo.
echo [HATA] Islem tamamlanamadi.
echo Yukaridaki hata mesajini kontrol et.
pause
exit /b 1
