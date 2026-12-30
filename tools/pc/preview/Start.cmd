@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "app=%LOCALAPPDATA%\Programs\KO-OP\KO-OP.exe"
if not exist "%app%" set "app=%LOCALAPPDATA%\Programs\koop-desktop\KO-OP.exe"
if not exist "%app%" set "app=%ProgramFiles%\KO-OP\KO-OP.exe"
if not exist "%app%" (
  echo Install KO-OP first. See README.txt
  pause
  exit /b 1
)
echo KO-OP Preview @BUILD@. Checking Base game and Seoul landmarks...
setlocal
if not "@REPAIR@"=="" if defined HTTPS_PROXY if not defined NODE_USE_ENV_PROXY set "NODE_USE_ENV_PROXY=1"
set "ELECTRON_RUN_AS_NODE=1"
"%app%" "%~dp0prepare.cjs" "%APPDATA%" "@BUILD@"@REPAIR@
if errorlevel 1 (
  echo Preview unavailable. See README.txt
  pause
  exit /b 1
)
endlocal
set "ELECTRON_RUN_AS_NODE="
set "KOOP_PLAY=1"
set "KOOP_FILES=1"
set "KOOP_URL=https://koop-preview.invalid/?server=off"
"%app%" "--user-data-dir=%APPDATA%\KO-OP Preview\@BUILD@"
