@echo off
chcp 65001 >nul
setlocal
set "MOBILE_DIR=%~dp0"
set "TOOL_ROOT=%MOBILE_DIR%..\.android-toolchain"
set "JAVA_HOME=%TOOL_ROOT%\jdk"
set "ANDROID_HOME=%TOOL_ROOT%\sdk"
set "PATH=%JAVA_HOME%\bin;%PATH%"

if not exist "%MOBILE_DIR%android\keystore.properties" (
    echo 未找到 android\keystore.properties！
    echo 请先双击运行 create-release-keystore.cmd 生成你自己的正式上架签名密钥。
    pause
    exit /b 1
)

echo [1/4] 同步西湖光景最新网页离线资源...
cd /d "%MOBILE_DIR%"
"C:\Users\30479\.bun\bin\bun.exe" scripts\sync-web.cjs || goto :err

echo [2/4] 同步至 Capacitor Android 工程...
"C:\Users\30479\.bun\bin\bun.exe" x cap copy android || goto :err

echo [3/4] 编译正式签名 Release APK 与 AAB...
cd /d "%MOBILE_DIR%android"
call gradlew.bat assembleRelease bundleRelease --no-daemon || goto :err

echo [4/4] 导出至 releases\ 目录...
if not exist "%MOBILE_DIR%releases" mkdir "%MOBILE_DIR%releases"
copy /Y "%MOBILE_DIR%android\app\build\outputs\apk\release\app-release.apk" "%MOBILE_DIR%releases\西湖光景-v1.0.0-release.apk" >nul
copy /Y "%MOBILE_DIR%android\app\build\outputs\bundle\release\app-release.aab" "%MOBILE_DIR%releases\西湖光景-v1.0.0-release.aab" >nul
echo 完成！
echo - 华为/小米/国内安卓商店上传：releases\西湖光景-v1.0.0-release.apk
echo - Google Play 上传：releases\西湖光景-v1.0.0-release.aab
pause
exit /b 0

:err
echo 正式包构建失败，请检查上方错误信息。
pause
exit /b 1
