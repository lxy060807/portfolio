# 《西湖光景》国内应用商店上架清单（华为 / 小米 / 中国区 App Store）

## 基本信息（已写入工程配置）
- **应用名称**：西湖光景
- **应用包名（Bundle ID / Application ID）**：`com.westlake.lightscape`
- **版本号**：`1.0.0`（`versionCode: 1`）
- **核心原生能力**：离线三维渲染 + `@capacitor/geolocation`（按需定位）+ `@capacitor/haptics`（四季/滑块线性马达震动）+ `@capacitor/share`（系统分享）+ `@capacitor/status-bar`（昼夜状态栏同步）+ 首次启动隐私合规弹窗（同意前严禁调用定位）。

---

## 一、已内置的合规与审核就绪项
1. **首次启动《用户协议与隐私政策》弹窗**（`src/capacitor-bridge.js`）：
   - 同意前全局拦截 `navigator.geolocation`，绝不提前申请定位权限。
   - 提供「同意并继续」与「仅浏览不定位」双选项，拒绝定位后全站 3D 浏览与手动选点完全可用。
   - 「更多」弹窗内提供「隐私与协议设置」入口，支持随时重看条款或撤回授权。
2. **独立《用户协议与隐私政策》页面**（`src/privacy.html`）：
   - 建议同步放到你的 GitHub Pages 或自有域名下（例如 `https://你的域名/privacy.html`），提审时填入各商店“隐私政策 URL”。
3. **安全与权限最小化**：
   - Android `AndroidManifest.xml` 已配置 `allowBackup="false"`、`usesCleartextTraffic="false"`，仅声明 `INTERNET`、`ACCESS_COARSE_LOCATION`、`ACCESS_FINE_LOCATION`、`VIBRATE`。
   - iOS `Info.plist` 已配置中文 `NSLocationWhenInUseUsageDescription` 及 `ITSAppUsesNonExemptEncryption = false`。
4. **应用图标与启动屏**：
   - `assets/icon-1024.png`（1024×1024 无透明通道，可直接上传 App Store Connect / 华为 AGC / 小米开放平台）。
   - Android `mipmap-*` 自适应图标与启动屏已自动写入 `android/app/src/main/res/`。

---

## 二、正式上架国内商店前需办理的 3 项手续

### 1. 工信部 App 备案（华为 / 小米 / 中国区 App Store 必查）
- 需准备一个已完成实名认证的**自有域名**（如阿里云/腾讯云购买，首年约 30–60 元）+ 云服务商备案入口。
- 备案时需填写：应用名称 `西湖光景`、包名 `com.westlake.lightscape`、以及正式签名证书的 **SHA-256 指纹与公钥 MD5**（见下方第 3 点）。
- 审核周期通常 1–3 周，通过后获得 `浙ICP备XXXXXXXX号-XA` 备案号，填入华为/小米后台与 App Store Connect。

### 2. 软件著作权或电子版权证书（华为 / 小米安卓商店必查）
- **个人免费方式**：登录「中国版权保护中心」官网提交软件著作权登记（准备前后各 30 页源码文档 + 说明书截图，常规约 1–2 个月）。
- **快速方式**：通过易版权/中国版权保护中心合作渠道办理 App 电子版权认证（约 3–7 个工作日）。

### 3. 生成正式发布签名证书（Release Keystore，务必备份妥善保管！）
当前生成的 `debug.apk` 仅用于真机自测安装；正式上架华为/小米商店时，用便携 JDK 的 `keytool` 生成你自己的正式签名密钥（只需执行一次，切勿丢失！）：
```powershell
& "C:\Users\30479\Documents\ChatGPT\New project\.android-toolchain\jdk\bin\keytool.exe" `
  -genkey -v -keystore westlake-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias westlake
```
生成后查看备案所需的 SHA-256 指纹：
```powershell
& "C:\Users\30479\Documents\ChatGPT\New project\.android-toolchain\jdk\bin\keytool.exe" `
  -list -v -keystore westlake-release.jks -alias westlake
```
随后运行 `./gradlew assembleRelease` 即可产出正式签名 APK（华为/小米均支持直接上传 Release APK）。

---

## 三、中国区 Apple App Store 提审要点
1. 注册 Apple Developer Program（\$99/年），在 App Store Connect 新建 App（Bundle ID `com.westlake.lightscape`），并填入工信部 App 备案号。
2. 方式 A：借用 Mac 打开 `westlake-mobile/ios/App/App.xcworkspace`（先运行 `pod install`），Archive 上传 TestFlight 与提审。
3. 方式 B：使用已配好的 `.github/workflows/build-mobile.yml` 在 GitHub Actions `macos-15` 云端自动构建验证。
4. 审核备注建议写明：“全部 3D 西湖地形、建筑模型与实拍图片已离线内置于 App 本地，不依赖网页加载；同时集成了原生定位、触觉反馈与系统分享。”
