@echo off
setlocal

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\refresh-vinted-local.ps1"
if errorlevel 1 (
  echo.
  echo Odświeżanie nie powiodło się. Przeczytaj komunikat powyżej.
  pause
  exit /b 1
)

echo.
echo Zakończono pomyślnie.
pause
