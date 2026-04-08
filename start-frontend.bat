@echo off
chcp 65001
cd /d D:\eat\eat-project\eat-frontend
echo Starting frontend service...
echo Working directory: %CD%
call npm run serve
pause
