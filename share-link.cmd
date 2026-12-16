@echo off
REM Double-click this file to put EmpowerHer online and get a shareable link.
REM It needs Git Bash (installed with Git for Windows).

setlocal

set "BASH=%ProgramFiles%\Git\bin\bash.exe"
if not exist "%BASH%" set "BASH=%ProgramFiles(x86)%\Git\bin\bash.exe"
if not exist "%BASH%" set "BASH=%LOCALAPPDATA%\Programs\Git\bin\bash.exe"

if not exist "%BASH%" (
  echo.
  echo   Git Bash was not found. Install Git for Windows from https://git-scm.com/download/win
  echo   and then double-click this file again.
  echo.
  pause
  exit /b 1
)

"%BASH%" "%~dp0share-link.sh"

echo.
echo   The link window has closed.
pause
