@echo off
chcp 65001 >nul
echo ========================================
echo   历史粘贴板 - 打包构建脚本
echo ========================================
echo.

cd /d "%~dp0.."

set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
set ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/
set ELECTRON_RUN_AS_NODE=

echo [1/1] 正在打包...
npx electron-builder --win --x64

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo   打包成功！文件在 dist\ 目录下
    echo ========================================
    dir dist\*.exe 2>nul
) else (
    echo.
    echo 打包失败，错误码: %ERRORLEVEL%
    echo 请检查上方错误信息
)

pause
