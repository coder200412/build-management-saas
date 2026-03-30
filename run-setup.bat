@echo off
setlocal enabledelayedexpansion

REM Backend directories
for %%D in (
  "backend\src\controllers"
  "backend\src\middleware"
  "backend\src\routes"
  "backend\src\services"
  "backend\src\utils"
  "backend\src\config"
  "backend\prisma"
  "backend\logs"
  "frontend\src\app\(auth)"
  "frontend\src\app\(dashboard)"
  "frontend\src\app\api"
  "frontend\src\components\ui"
  "frontend\src\components\layout"
  "frontend\src\components\auth"
  "frontend\src\components\tasks"
  "frontend\src\components\kanban"
  "frontend\src\lib"
  "frontend\src\hooks"
  "frontend\src\types"
  "frontend\public"
  ".github\workflows"
) do (
  if not exist "%%D" mkdir "%%D"
  echo Created: %%D
)

echo.
echo Directory structure created successfully!
