
@echo off
chcp 65001 > nul
title LoxAI - GitHub Deploy

echo ========================================================
echo       LoxAI Web - GitHub'a Yukleniyor
echo ========================================================
echo.

cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\Programs\MinGit\cmd;%PATH%"

echo [1/5] Uretim derlemesi yapiliyor...
call npm run build
if errorlevel 1 goto hata

echo.
echo [2/5] Git kullanici bilgileri ayarlaniyor...

git config --global user.name "lopix31"
git config --global user.email "lopix037@gmail.com"

echo.
echo [3/5] Git deposu ve remote ayarlaniyor...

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
echo [4/5] Degisiklikler kaydediliyor...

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
echo [5/5] GitHub'a gonderiliyor...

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
