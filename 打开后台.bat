@echo off
chcp 936 >nul
title DoMyself 本地后台（这个窗口别关）
cd /d "%~dp0"

rem ============ 1. 后台已经在跑？直接开浏览器 ============
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:4319/api/state' -UseBasicParsing -TimeoutSec 1; if ($r.StatusCode -eq 200) { exit 3 } } catch {}; exit 0"
if errorlevel 3 goto :running

rem ============ 2. 找 pnpm（优先用 npm 装的全局 pnpm） ============
set "PNPM="
if exist "%APPDATA%\npm\pnpm.cmd" set "PNPM=%APPDATA%\npm\pnpm.cmd"
if not defined PNPM (where pnpm >nul 2>nul && set "PNPM=pnpm")
if not defined PNPM goto :nopnpm

echo 正在启动 DoMyself 本地后台……
echo 地址： http://127.0.0.1:4319  （启动后会自动打开浏览器）
echo.
echo 这个窗口别关，关掉后台就停了；不用的时候直接关掉它就行。
echo.

if not "%NO_OPEN%"=="1" start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i = 0; $i -lt 60; $i++) { try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:4319/api/state' -UseBasicParsing -TimeoutSec 1; if ($r.StatusCode -eq 200) { Start-Process 'http://127.0.0.1:4319'; break } } catch {}; Start-Sleep -Milliseconds 500 }"

call "%PNPM%" admin
echo.
echo 后台已停止。如果不是你主动关的，把上面的报错截图发我。
if not "%NO_OPEN%"=="1" pause
exit /b 0

:running
echo 后台已经在运行，直接帮你打开浏览器： http://127.0.0.1:4319
if not "%NO_OPEN%"=="1" start "" "http://127.0.0.1:4319"
exit /b 0

:nopnpm
echo 没找到 pnpm。
echo 请在项目目录执行： npm install -g pnpm
if not "%NO_OPEN%"=="1" pause
exit /b 1