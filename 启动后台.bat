@echo off
chcp 65001 >nul
cd /d "%~dp0"
title DoMyself 本地后台
echo 正在启动 DoMyself 本地后台...
echo 启动后浏览器会自动打开 http://127.0.0.1:4319
echo 不要关闭这个黑窗口；不用时直接关掉即可。
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:4319"
call pnpm admin
echo.
echo 后台已停止。按任意键关闭窗口。
pause >nul