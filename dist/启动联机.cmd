@echo off
chcp 65001 >nul
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
  echo 房主需要安装 Node.js 22 或更高版本：https://nodejs.org/
  pause
  exit /b 1
)
node server.cjs --open
if errorlevel 1 pause
