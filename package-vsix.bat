@echo off
setlocal EnableExtensions

rem Package the VS Code extension into a VSIX on Windows.
rem Usage:
rem   package-vsix.bat
rem   package-vsix.bat custom-name.vsix

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
	echo [ERROR] Node.js was not found in PATH.
	exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
	echo [ERROR] npm was not found in PATH.
	exit /b 1
)

if not exist "package.json" (
	echo [ERROR] package.json was not found. Run this script from the repository root.
	exit /b 1
)

set "OUT_DIR=%~dp0dist-vsix"
if not exist "%OUT_DIR%" mkdir "%OUT_DIR%"

if "%~1"=="" (
	for /f "usebackq delims=" %%A in (`node -p "const p=require('./package.json'); (p.name || 'cline') + '-' + p.version + '.vsix'"`) do set "VSIX_NAME=%%A"
) else (
	set "VSIX_NAME=%~nx1"
)

set "OUT_FILE=%OUT_DIR%\%VSIX_NAME%"

echo [INFO] Repository: %CD%
echo [INFO] Output: %OUT_FILE%
echo [INFO] Running VSIX package build...

call npx vsce package --allow-package-secrets sendgrid --out "%OUT_FILE%"
if errorlevel 1 (
	echo [ERROR] VSIX packaging failed.
	exit /b 1
)

echo [OK] VSIX packaged successfully:
echo %OUT_FILE%
endlocal
