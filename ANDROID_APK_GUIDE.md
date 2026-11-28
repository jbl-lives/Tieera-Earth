# Building the Tierra Android APK (Antigravity / Capacitor Guide)

This project is pre-configured for packaging into a native Android `.apk` using **Capacitor** (`capacitor.config.ts`, `base: './'` in `vite.config.ts`, Android `viewport-fit=cover`, and automatic offline **Device Voice** detection when running inside a native WebView).

## 1. Install Dependencies & Capacitor

From the project root in **Antigravity**:

```bash
npm install
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
```

## 2. Build the Web Bundle

```bash
npm run build
```

*(Optional)* If you want the Android APK to use your hosted server-side Gemini AI voices (`/api/tts`) in addition to the offline Android Device Voice, set `VITE_API_BASE_URL` before building:

```bash
VITE_API_BASE_URL="https://your-hosted-tierra-url.run.app" npm run build
```

If left unset, the Breathing Coach automatically defaults to Android's built-in offline **Device Voice**, while all 16 synthesized soundscapes, Tibetan singing bowls, haptic breath pulses, and the local reflection journal work 100% offline.

## 3. Add & Sync the Android Project

```bash
npx cap add android
npx cap sync android
```

## 4. Enable Haptic Vibration Permission

Open `android/app/src/main/AndroidManifest.xml` and ensure the vibration permission is present inside `<manifest>`:

```xml
<uses-permission android:name="android.permission.VIBRATE" />
```

## 5. Compile the Debug APK

Requires JDK 17+ and Android SDK (`ANDROID_HOME` configured):

```bash
cd android
./gradlew assembleDebug
```

Your installable APK will be created at:

`android/app/build/outputs/apk/debug/app-debug.apk`
