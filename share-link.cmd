@echo off
REM Double-click this file to put EmpowerHer online and get a shareable link.
REM It needs Git Bash (installed with Git for Windows).
REM
REM Anything you pass is forwarded, e.g.:  share-link.cmd --seed

setlocal

REM Prefer a Git-provided bash (covers WinGet, Chocolatey and custom install
REM locations), then any bash on PATH (Scoop, MSYS2, Cygwin).
set "BASH="
for /f "delims=" %%i in ('where bash 2^>nul') do (
  if not defined BASH (
    echo %%i | find /i "\Git\" >nul
    if not errorlevel 1 set "BASH=%%i"
  )
)
for /f "delims=" %%i in ('where bash 2^>nul') do (
  if not defined BASH set "BASH=%%i"
)
if not defined BASH if exist "%ProgramFiles%\Git\bin\bash.exe" set "BASH=%ProgramFiles%\Git\bin\bash.exe"
if not defined BASH if exist "%ProgramFiles(x86)%\Git\bin\bash.exe" set "BASH=%ProgramFiles(x86)%\Git\bin\bash.exe"
if not defined BASH if exist "%LOCALAPPDATA%\Programs\Git\bin\bash.exe" set "BASH=%LOCALAPPDATA%\Programs\Git\bin\bash.exe"

if not defined BASH (
  echo.
  echo   Git Bash was not found on this computer, and the one-command share needs it.
  echo.
  echo   Either install Git for Windows from https://git-scm.com/download/win
  echo   and double-click this file again, or run the script from any shell that
  echo   has bash, ssh and curl:
  echo.
  echo       bash share-link.sh
  echo.
  pause
  exit /b 1
)

"%BASH%" "%~dp0share-link.sh" %*

echo.
echo   The link window has closed.
pause
