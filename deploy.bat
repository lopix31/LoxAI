@echo off
setlocal EnableExtensions
chcp 65001 > nul
title LoxAI - GitHub Deploy
cd /d "%~dp0"

set "PATH=%LOCALAPPDATA%\Programs\MinGit\cmd;%ProgramFiles%\Git\cmd;%ProgramFiles(x86)%\Git\cmd;%PATH%"

echo ========================================================
echo   LoxAI - GitHub Deploy ve Actions Yayini
echo ========================================================
echo.

where git >nul 2>nul
if errorlevel 1 goto NO_GIT

REM --- 1) Uretim derlemesini dogrula ---
where npm >nul 2>nul
if errorlevel 1 goto SKIP_BUILD

echo [1/4] Uretim derlemesi kontrol ediliyor (npm run build)...
call npm run build
if errorlevel 1 goto BUILD_ERR
echo [OK] Derleme basarili.
echo.
goto CHECK_GIT

:SKIP_BUILD
echo [BILGI] npm bulunamadi, yerel derleme kontrolu atlandi.
echo.

REM --- 2) Git deposu ve remote kontrolu ---
:CHECK_GIT
if exist ".git" goto CHECK_USER
echo [2/4] Git deposu baslatiliyor (main branch)...
git init -b main
if errorlevel 1 (
    git init
    git branch -M main
)
echo.

:CHECK_USER
set "GIT_NAME="
set "GIT_EMAIL="
for /f "delims=" %%n in ('git config user.name 2^>nul') do set "GIT_NAME=%%n"
for /f "delims=" %%e in ('git config user.email 2^>nul') do set "GIT_EMAIL=%%e"
if not "%GIT_NAME%"=="" if not "%GIT_EMAIL%"=="" goto CHECK_REMOTE

echo [BILGI] Git kullanici bilgileri eksik.
if "%GIT_NAME%"=="" set /p "GIT_NAME=Git kullanici adiniz: "
if "%GIT_EMAIL%"=="" set /p "GIT_EMAIL=Git e-posta adresiniz: "
if "%GIT_NAME%"=="" goto USER_ERR
if "%GIT_EMAIL%"=="" goto USER_ERR
git config user.name "%GIT_NAME%"
git config user.email "%GIT_EMAIL%"
echo.

:CHECK_REMOTE
set "CURRENT_REMOTE="
for /f "delims=" %%r in ('git remote get-url origin 2^>nul') do set "CURRENT_REMOTE=%%r"
if not "%CURRENT_REMOTE%"=="" goto SHOW_REMOTE

echo [BILGI] GitHub uzak depo (origin) henuz tanimli degil.
set "REPO_URL="
set /p "REPO_URL=GitHub repo URL girin (orn: https://github.com/kullanici/LoxAI.git): "
if "%REPO_URL%"=="" goto EMPTY_URL
set "REPO_URL=%REPO_URL:"=%"
git remote add origin "%REPO_URL%"
if errorlevel 1 goto REMOTE_ERR
set "CURRENT_REMOTE=%REPO_URL%"
echo.

:SHOW_REMOTE
echo [2/4] Hedef depo: %CURRENT_REMOTE%

REM --- 3) Branch ve commit ---
set "BRANCH="
for /f "delims=" %%b in ('git symbolic-ref --short HEAD 2^>nul') do set "BRANCH=%%b"
if "%BRANCH%"=="" set "BRANCH=main"
echo [2/4] Aktif branch: %BRANCH%
echo.

echo [3/4] Degisiklikler hazirlaniyor (git add -A)...
git add -A
if errorlevel 1 goto ADD_ERR

git diff --cached --quiet
if errorlevel 1 goto DO_COMMIT
echo [BILGI] Yeni degisiklik bulunamadi, mevcut commit'ler gonderilecek.
goto DO_PUSH

:DO_COMMIT
set "AUTO_MSG="
for /f "delims=" %%t in ('powershell -NoProfile -Command "Get-Date -Format 'yyyy-MM-dd HH:mm'" 2^>nul') do set "AUTO_MSG=LoxAI guncelleme (%%t)"
if "%AUTO_MSG%"=="" set "AUTO_MSG=LoxAI guncelleme"

set "COMMIT_MSG="
set /p "COMMIT_MSG=Commit mesaji (bos = %AUTO_MSG%): "
if "%COMMIT_MSG%"=="" set "COMMIT_MSG=%AUTO_MSG%"
git commit -m "%COMMIT_MSG%"
if errorlevel 1 goto COMMIT_ERR
echo.

REM --- 4) GitHub'a gonder ---
:DO_PUSH
echo [4/4] GitHub'a gonderiliyor (origin/%BRANCH%)...
echo Eger tarayici acilirsa lutfen GitHub girisinizi onaylayin.
echo.

git push -u origin "%BRANCH%"
if errorlevel 1 goto PUSH_RETRY

echo.
echo ========================================================
echo   BASARILI! LoxAI dosyalari GitHub'a yuklendi.
echo   Depo: %CURRENT_REMOTE%
echo   Branch: %BRANCH%
echo ========================================================
echo.

echo [KONTROL] Canli GitHub Pages durumu kontrol ediliyor...
powershell -NoProfile -Command "$u='%CURRENT_REMOTE%'; if($u -match 'github\.com[:/]([^/]+)/([^/.]+)(?:\.git)?$'){ $o=$Matches[1]; $r=$Matches[2]; $pagesUrl=if($r -ieq ($o+'.github.io')){'https://'+$o+'.github.io/'}else{'https://'+$o+'.github.io/'+$r+'/'}; $settingsUrl='https://github.com/'+$o+'/'+$r+'/settings/pages'; Write-Host ('  Site URL: ' + $pagesUrl); try { $resp=Invoke-WebRequest -Uri ($pagesUrl+'?nocache='+[guid]::NewGuid()) -UseBasicParsing -TimeoutSec 10; if($resp.Content -match '/src/main\.jsx'){ Write-Host '  [UYARI] Site su an ham kaynak kodu (/src/main.jsx) sunuyor!' -ForegroundColor Yellow; Write-Host '  Settings -> Pages -> Source secenegini GitHub Actions yapin.' -ForegroundColor Yellow; Start-Process $settingsUrl } else { Write-Host '  [OK] Canli site derlenmis surumu yayinliyor.' -ForegroundColor Green } } catch { Write-Host '  [BILGI] Pages henuz aktif degil veya build suruyor (1-2 dk bekleyin).' -ForegroundColor Yellow; Write-Host ('  Ayarlar: ' + $settingsUrl) } }"
echo.
echo   GitHub Actions otomatik build ve Pages yayinini baslatir.
echo   (Ilk seferde: Settings -^> Pages -^> Source: "GitHub Actions")
echo.
goto END

:PUSH_RETRY
echo.
echo [UYARI] Ilk push reddedildi (uzak depoda yeni commit olabilir).
set "DO_PULL="
set /p "DO_PULL=git pull --rebase origin %BRANCH% ile birlestirip tekrar denensin mi? (E/H): "
if /i not "%DO_PULL%"=="E" goto PUSH_ERR

git pull --rebase origin "%BRANCH%"
if errorlevel 1 goto PUSH_ERR

git push -u origin "%BRANCH%"
if errorlevel 1 goto PUSH_ERR

echo.
echo ========================================================
echo   BASARILI! Birlestirme ve push tamamlandi.
echo   Depo: %CURRENT_REMOTE%
echo ========================================================
echo.
goto END

:NO_GIT
echo [HATA] Git bulunamadi.
echo Lutfen Git kurup tekrar deneyin: https://git-scm.com
echo.
goto END

:BUILD_ERR
echo.
echo [HATA] Derleme basarisiz oldu. Push iptal edildi.
echo.
goto END

:USER_ERR
echo.
echo [HATA] Git kullanici adi veya e-posta bos birakilamaz.
echo.
goto END

:EMPTY_URL
echo.
echo [HATA] Repo URL bos birakilamaz.
echo.
goto END

:REMOTE_ERR
echo.
echo [HATA] Remote eklenemedi. Repo URL formatini kontrol edin.
echo.
goto END

:ADD_ERR
echo.
echo [HATA] Dosyalar hazirlanamadi (git add -A).
echo.
goto END

:COMMIT_ERR
echo.
echo [HATA] Commit olusturulamadi.
echo.
goto END

:PUSH_ERR
echo.
echo [HATA] Yukleme sirasinda bir sorun olustu.
echo Lutfen GitHub oturumunuzu, internet baglantinizi ve depo adresini kontrol edin.
echo.

:END
pause
