@echo off
echo Creating project structure...

REM Backend directories
mkdir backend\src\controllers 2>nul
mkdir backend\src\middleware 2>nul
mkdir backend\src\routes 2>nul
mkdir backend\src\services 2>nul
mkdir backend\src\utils 2>nul
mkdir backend\src\config 2>nul
mkdir backend\prisma 2>nul
mkdir backend\logs 2>nul

REM Frontend directories
mkdir frontend\src\app\(auth) 2>nul
mkdir frontend\src\app\(dashboard) 2>nul
mkdir frontend\src\app\api 2>nul
mkdir frontend\src\components\ui 2>nul
mkdir frontend\src\components\layout 2>nul
mkdir frontend\src\components\auth 2>nul
mkdir frontend\src\components\tasks 2>nul
mkdir frontend\src\components\kanban 2>nul
mkdir frontend\src\lib 2>nul
mkdir frontend\src\hooks 2>nul
mkdir frontend\src\types 2>nul
mkdir frontend\public 2>nul

REM GitHub workflows
mkdir .github\workflows 2>nul

echo.
echo Directory structure created successfully!
echo.
echo Installing backend dependencies...
cd backend
call npm init -y >nul 2>&1
echo Backend initialized!

cd ..
echo.
echo Installing frontend dependencies...
cd frontend
call npm init -y >nul 2>&1
echo Frontend initialized!

cd ..
echo.
echo Setup complete! Run the setup script to install all dependencies.
