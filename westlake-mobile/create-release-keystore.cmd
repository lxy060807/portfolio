@echo off
chcp 65001 >nul
setlocal
set "MOBILE_DIR=%~dp0"
set "TOOL_ROOT=%MOBILE_DIR%..\.android-toolchain"
set "KEYTOOL=%TOOL_ROOT%\jdk\bin\keytool.exe"
set "JKS=%MOBILE_DIR%android\app\westlake-release.jks"
set "PROPS=%MOBILE_DIR%android\keystore.properties"

if exist "%JKS%" (
    echo 检测到已存在正式签名密钥：%JKS%
    echo 为防覆盖已有商店签名，脚本已停止。下面为你输出当前密钥的备案指纹：
    echo.
    "%KEYTOOL%" -list -v -keystore "%JKS%" -alias westlake
    pause
    exit /b 0
)

echo ============================================================
echo   生成《西湖光景》国内应用商店正式发布签名密钥（仅需一次）
echo   请牢记并多处备份密码与 westlake-release.jks 文件！
echo ============================================================
set /p "STOREPASS=请设置签名密钥库密码（至少 6 位，建议字母+数字）："
if "%STOREPASS%"=="" (
    echo 密码不能为空。
    pause
    exit /b 1
)

"%KEYTOOL%" -genkey -v -keystore "%JKS%" -storetype PKCS12 -keyalg RSA -keysize 2048 -validity 10000 -alias westlake -storepass "%STOREPASS%" -keypass "%STOREPASS%" -dname "CN=West Lake Lightscape, OU=Studio, O=West Lake Lightscape, L=Hangzhou, ST=Zhejiang, C=CN"
if errorlevel 1 (
    echo 生成失败，请检查上方提示。
    pause
    exit /b 1
)

(
echo storeFile=westlake-release.jks
echo storePassword=%STOREPASS%
echo keyAlias=westlake
echo keyPassword=%STOREPASS%
) > "%PROPS%"

echo.
echo [成功] 已生成正式签名密钥并写入本地 android\keystore.properties（不会提交 Git）
echo 下方 SHA256 与 MD5 指纹可直接用于工信部 App 备案与华为/小米开放平台登记：
echo ============================================================
"%KEYTOOL%" -list -v -keystore "%JKS%" -alias westlake -storepass "%STOREPASS%" | findstr /C:"MD5:" /C:"SHA1:" /C:"SHA256:"
echo ============================================================
echo 接下来可双击 build-release.cmd 生成正式上架签名版 APK 与 AAB！
pause
