@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
rem Optional portable Node downloaded from nodejs.org; never installed automatically.
if exist ".local\tools\node-v24.22.1-win-x64\node.exe" set "PATH=%CD%\.local\tools\node-v24.22.1-win-x64;%PATH%"
where.exe /q node.exe || (
  echo Node.js not found. See README.md for Node.js 24.22.1 setup.
  if not defined QUIZFLOW_NO_PAUSE pause
  exit /b 1
)
rem Prefer a deliberately installed project-local pnpm; otherwise also recognize npm's default user bin.
if exist ".local\tools\pnpm\node_modules\.bin\pnpm.cmd" set "PATH=%CD%\.local\tools\pnpm\node_modules\.bin;%PATH%"
where.exe /q pnpm.cmd
if errorlevel 1 if defined APPDATA if exist "%APPDATA%\npm\pnpm.cmd" set "PATH=%APPDATA%\npm;%PATH%"
node.exe tools/launch.mjs %*
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" if not defined QUIZFLOW_NO_PAUSE pause
exit /b %RESULT%
