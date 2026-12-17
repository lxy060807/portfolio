@echo off
chcp 65001 >nul
setlocal
set "MOBILE_DIR=%~dp0"
set "TOOL_ROOT=%MOBILE_DIR%..\.android-toolchain"
set "JAVA_HOME=%TOOL_ROOT%\jdk"
set "ANDROID_HOME=%TOOL_ROOT%\sdk"
set "PATH=%JAVA_HOME%\bin;%PATH%"

echo [1/4] 同步西湖光景最新网页离线资源...
cd /d "%MOBILE_DIR%"
"C:\Users\30479\.bun\bin\bun.exe" scripts\sync-web.cjs || goto :err

echo [2/4] 同步至 Capacitor Android / iOS 原生工程...
"C:\Users\30479\.bun\bin\bun.exe" x cap copy android || goto :err

echo [3/4] 编译 Android APK...
cd /d "%MOBILE_DIR%android"
call gradlew.bat assembleDebug --no-daemon || goto :err

echo [4/4] 输出安装包到 releases\西湖光景-v1.0.0-debug.apk ...
if not exist "%MOBILE_DIR%releases" mkdir "%MOBILE_DIR%releases"
copy /Y "%MOBILE_DIR%android\app\build\outputs\apk\debug\app-debug.apk" "%MOBILE_DIR%releases\西湖光景-v1.0.0-debug.apk" >nul
echo 完成！安装包路径：%MOBILE_DIR%releases\西湖光景-v1.0.0-debug.apk
pause
exit /b 0

:err
echo 构建失败，请检查上方错误信息。
pause
exit /b 1
