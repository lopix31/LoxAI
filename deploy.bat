@echo off
chcp 65001 > nul
echo ========================================================
echo   LoxAI Web - GitHub'a Yukleniyor (lopix31/loxai)...
echo ========================================================
echo.

cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\Programs\MinGit\cmd;%PATH%"

echo [1/4] Uretim derlemesi kontrol ediliyor (npm run build)...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [HATA] Derleme basarisiz oldu.
    pause
    exit /b 1
)

echo.
echo [2/4] Git deposu ve remote ayarlaniyor...
if not exist ".git" (
    git init -b main
)
git remote get-url origin > nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    git remote add origin https://github.com/lopix31/loxai.git
) else (
    git remote set-url origin https://github.com/lopix31/loxai.git
)

echo.
echo [3/4] Degisiklikler kaydediliyor...
git add -A
git diff --cached --quiet
if %ERRORLEVEL% NEQ 0 (
    git commit -m "chore: update LoxAI build"
)

echo.
echo [4/4] GitHub'a gonderiliyor (Push)...
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================================
    echo   BASARILI! LoxAI dosyalari GitHub'a yuklendi.
    echo   Site: https://lopix31.github.io/loxai/
    echo   Ilk yayinda GitHub Repo ^> Settings ^> Pages ^> Source:
    echo   "GitHub Actions" secili oldugundan emin olun.
    echo ========================================================
    echo.
) else (
    echo.
    echo [HATA] Push sirasinda bir sorun olustu.
    echo Uzak depoda cakisan commit varsa "git pull origin main --rebase" deneyin.
)

pause
