# 🏗️ BARONET — Master Development Plan (AI-Hardened Edition)
## Comprehensive Architecture & Implementation Blueprint

> **🚨 MANDATORY PREAMBLE FOR ANY AI AGENT READING THIS FILE:**
> This document is the **single source of truth**. You MUST follow every subtask's Acceptance Criteria verbatim. Do NOT substitute "easier" npm packages for native modules. Do NOT skip the Expo Config Plugin step. Do NOT assume an Android emulator has a barometer (it does not). If any subtask requires a **HUMAN-ONLY** action (marked with 👤), STOP and prompt the human operator to perform it manually. Never fabricate Firebase credentials, keystores, or API keys.

**Reference:** [PRD.md](file:///home/delta/main_app/docs/PRD.md)
**Tech Stack:** React Native (Expo bare workflow + Config Plugins) · Firebase · Node.js Cloud Functions · H3-js v4 · OpenWeather API
**Last Updated:** 2026-07-10

---

## Table of Contents
- [0. AI Agent Critical Guardrails (READ FIRST)](#0-ai-agent-critical-guardrails)
- [1. Technology Decisions & Rationale](#1-technology-decisions--rationale)
- [2. Repository Structure](#2-repository-structure)
- [Phase 0 — Project Bootstrap & DevOps Foundation (Week 1)](#phase-0--project-bootstrap--devops-foundation-week-1)
- [Phase 1 — Core Sensor Engine & On-Device Pipeline (Weeks 2-4)](#phase-1--core-sensor-engine--on-device-pipeline-weeks-2-4)
- [Phase 2 — Privacy Layer & Data Transport (Weeks 5-6)](#phase-2--privacy-layer--data-transport-weeks-5-6)
- [Phase 3 — Cloud Backend & Real-Time Aggregation (Weeks 7-9)](#phase-3--cloud-backend--real-time-aggregation-weeks-7-9)
- [Phase 4 — Weather Data Fusion & Nowcasting Engine (Weeks 10-12)](#phase-4--weather-data-fusion--nowcasting-engine-weeks-10-12)
- [Phase 5 — Citizen App UI/UX (Weeks 6-12 Parallel)](#phase-5--citizen-app-uiux-weeks-6-12-parallel)
- [Phase 6 — Alert System & Haptic "Pressure Pulse" (Weeks 11-14)](#phase-6--alert-system--haptic-pressure-pulse-weeks-11-14)
- [Phase 7 — Professional Dashboard (Web) (Weeks 13-18)](#phase-7--professional-dashboard-web-weeks-13-18)
- [Phase 8 — ML Anomaly Detection & Model Training (Weeks 14-20)](#phase-8--ml-anomaly-detection--model-training-weeks-14-20)
- [Phase 9 — Testing, Security Audit & Performance (Weeks 18-22)](#phase-9--testing-security-audit--performance-weeks-18-22)
- [Phase 10 — Pilot Deployment & Iteration (Weeks 20-24)](#phase-10--pilot-deployment--iteration-weeks-20-24)
- [Data Models & Schema Reference](#data-models--schema-reference)
- [API Contract Reference](#api-contract-reference)
- [Risk Register](#risk-register)

---

## 0. AI Agent Critical Guardrails

### 0.1 The Seven Deadly Sins (DO NOT DO THESE)

| # | Sin | Why It Fails | Correct Behavior |
|---|-----|--------------|------------------|
| 1 | Using `react-native-sensors` as a drop-in replacement for the custom Kotlin module | Bypasses hardware batching → kills battery in 2 hours | Write `BarometerModule.kt` with `maxReportLatencyUs` batching |
| 2 | Dropping `.kt` files directly into `android/app/src/main/java/` without a Config Plugin | `npx expo prebuild` deletes them on next run | Write an **Expo Config Plugin** (`withBarometer.ts`) that injects files + manifest entries |
| 3 | Testing barometer code on Android Emulator | Emulators return `null` for `TYPE_PRESSURE` | MUST test on physical device (Pixel/Samsung with barometer) |
| 4 | Using `h3-js` v3.x with Hermes | `BigInt` crashes Hermes engine | Use `h3-js@^4.0.0` OR apply the BigInt polyfill in `metro.config.js` |
| 5 | Declaring `FOREGROUND_SERVICE` without type on Android 14+ | App crashes on launch with `SecurityException` | Declare `FOREGROUND_SERVICE_SPECIAL_USE` + set `foregroundServiceType="specialUse"` in service tag |
| 6 | Asking AI to "create a Firebase project" | AI cannot log into console, generate `google-services.json`, or deploy rules | 👤 HUMAN does this manually; AI writes code that consumes the credentials |
| 7 | Treating "no barometer" as an error condition | 30-40% of budget phones lack barometers | Gracefully degrade to "BaroNet Lite" (Receiver mode) |

### 0.2 Mandatory Build Order

AI agents MUST execute phases in this exact sequence. Do NOT parallelize native code with UI code.

```
Phase 0 (Bootstrap) → Phase 3 (Cloud Backend, TESTED WITH CURL)
                    → Phase 1.1 (Pure Kotlin proof-of-concept, TESTED ON PHYSICAL DEVICE)
                    → Phase 1.1 Config Plugin bridge
                    → Phase 1.2-1.5 (JS Service Layer)
                    → Phase 2 (Privacy + Transport)
                    → Phase 4, 5, 6 (parallel after Phase 2 works end-to-end)
                    → Phase 7, 8, 9, 10
```

### 0.3 HUMAN-ONLY Checkpoints (👤)

The following actions **cannot** be performed by an AI agent. When you reach these, STOP and instruct the human operator:

- 👤 **0.3.1** — Create Firebase project in console, download `google-services.json`
- 👤 **0.3.4** — Manually deploy Firestore rules via `firebase deploy --only firestore:rules`
- 👤 **1.1.0** — Run pure-Kotlin PoC on physical Android device, verify Logcat output
- 👤 **4.1.0** — Register OpenWeatherMap API key, store in Firebase Functions environment
- 👤 **7.1.3** — Generate Firebase Admin service account JSON for dashboard
- 👤 **10.1.2** — Upload APK to Google Play Internal Testing track

### 0.4 File Integrity Rule

Every Kotlin file, Config Plugin, and Cloud Function mentioned in this plan MUST be written in full. **Never** output a placeholder like `// TODO: implement logic`. If a file exceeds response limits, split it across multiple responses and label each part (`Part 1 of 3`).

---

## 1. Technology Decisions & Rationale

| Layer | Technology | Rationale |
|---|---|---|
| Mobile App | React Native (Expo bare workflow + Config Plugins) | Cross-platform potential; bare workflow + Config Plugins needed for native module access that survives `expo prebuild`. |
| Native Modules | Custom Kotlin bridge (NOT `react-native-sensors`) | Direct access to `Sensor.TYPE_PRESSURE`, `SensorManager`, hardware batching API with `maxReportLatencyUs`. |
| Foreground Service | Custom Kotlin `Service` + Config Plugin injection | Android requires Foreground Service with persistent notification. Must be injected via Config Plugin to survive `expo prebuild`. |
| Spatial Indexing | **h3-js v4.x** (NOT v3) | v4 removes `BigInt` dependency, runs natively on Hermes. Resolution 9 (~0.1 km²) for privacy. |
| Backend | Firebase (Firestore, Cloud Functions, FCM) | Real-time database, serverless functions, built-in push notifications. Ideal for MVP speed. |
| Stream Processing | Firebase Cloud Functions (trigger-based), migrate to Kafka post-MVP | Event-driven aggregation. |
| Weather API | OpenWeatherMap One Call API 3.0 | Temperature, humidity, radar, hourly forecasts. Free tier sufficient for MVP. |
| GIS/Elevation | OpenStreetMap Overpass API + Mapbox Terrain-RGB tiles | Digital Elevation Models for flood vulnerability scoring. |
| Maps (Mobile) | `react-native-maps` (Google Maps provider) | Pressure gradient visualization, storm maps, hex overlays. |
| Maps (Web) | `mapbox-gl` + `react-map-gl` | Deck.gl integration for dashboard. |
| ML | TensorFlow Lite (on-device) + Python/TF on Cloud Functions | Edge: threshold filters. Cloud: spatial anomaly detection. |
| State Management | Zustand | Lightweight, performant, minimal boilerplate. |
| Navigation | React Navigation v6+ | Industry standard. |
| Notifications | `@react-native-firebase/messaging` (FCM) | Topic-based targeting by H3 grid. |
| Charts | `victory-native` | Pressure trend graphs, contribution stats. |
| Auth | Firebase Auth (Anonymous + Google Sign-In) | Anonymous by default for privacy. |
| Professional Dashboard | Next.js + Deck.gl + Mapbox GL JS | Deck.gl for H3 hex layer rendering at county scale. |
| CI/CD | GitHub Actions + EAS Build (Expo) | Automated builds, OTA updates. |

---

## 2. Repository Structure

```
baronet/
 ├── app/                          # React Native app (Expo bare workflow)
 │   ├── android/                  # Generated by expo prebuild — DO NOT EDIT DIRECTLY
 │   ├── plugins/                  # 👇 Expo Config Plugins (CRITICAL)
 │   │   ├── withBarometer.ts      # Injects BarometerModule.kt + permissions
 │   │   ├── withForegroundService.ts
 │   │   └── withHaptics.ts
 │   ├── native/                   # Source-of-truth Kotlin files (copied by plugins)
 │   │   ├── BarometerModule.kt
 │   │   ├── BarometerPackage.kt
 │   │   ├── ForegroundServiceModule.kt
 │   │   ├── BaroNetForegroundService.kt
 │   │   ├── BootReceiver.kt
 │   │   └── HapticModule.kt
 │   ├── ios/                      # iOS (future)
 │   ├── src/
 │   │   ├── app/
 │   │   │   ├── App.tsx
 │   │   │   ├── navigation/
 │   │   │   │   ├── RootNavigator.tsx
 │   │   │   │   ├── TabNavigator.tsx
 │   │   │   │   └── types.ts
 │   │   │   └── providers/
 │   │   │       ├── AuthProvider.tsx
 │   │   │       ├── SensorProvider.tsx
 │   │   │       └── ThemeProvider.tsx
 │   │   ├── screens/
 │   │   │   ├── HomeScreen.tsx
 │   │   │   ├── MapScreen.tsx
 │   │   │   ├── AlertDetailScreen.tsx
 │   │   │   ├── ContributionScreen.tsx
 │   │   │   ├── SettingsScreen.tsx
 │   │   │   ├── OnboardingScreen.tsx
 │   │   │   └── ReportScreen.tsx
 │   │   ├── components/
 │   │   │   ├── common/
 │   │   │   │   ├── Button.tsx
 │   │   │   │   ├── Card.tsx
 │   │   │   │   ├── StatusBadge.tsx
 │   │   │   │   └── LoadingSpinner.tsx
 │   │   │   ├── home/
 │   │   │   │   ├── PressureTrendCard.tsx
 │   │   │   │   ├── WeatherSummaryCard.tsx
 │   │   │   │   ├── AlertBanner.tsx
 │   │   │   │   └── ContributionCounter.tsx
 │   │   │   ├── map/
 │   │   │   │   ├── StormMap.tsx
 │   │   │   │   ├── HexGridOverlay.tsx
 │   │   │   │   ├── PressureGradientLayer.tsx
 │   │   │   │   └── FloodReportMarker.tsx
 │   │   │   └── alerts/
 │   │   │       ├── PressurePulseOverlay.tsx
 │   │   │       └── TieredAlertCard.tsx
 │   │   ├── services/
 │   │   │   ├── barometer/
 │   │   │   │   ├── BarometerService.ts
 │   │   │   │   ├── PressureDeltaCalculator.ts
 │   │   │   │   ├── ElevationFilter.ts
 │   │   │   │   └── SensorBatchManager.ts
 │   │   │   ├── location/
 │   │   │   │   ├── LocationService.ts
 │   │   │   │   ├── H3Converter.ts
 │   │   │   │   └── AltitudeTracker.ts
 │   │   │   ├── privacy/
 │   │   │   │   ├── DifferentialPrivacy.ts
 │   │   │   │   └── DataAnonymizer.ts
 │   │   │   ├── network/
 │   │   │   │   ├── ApiClient.ts
 │   │   │   │   ├── DataUploader.ts
 │   │   │   │   └── WeatherApiService.ts
 │   │   │   ├── notifications/
 │   │   │   │   ├── FCMService.ts
 │   │   │   │   ├── HapticService.ts
 │   │   │   │   └── AlertManager.ts
 │   │   │   └── foreground/
 │   │   │       ├── ForegroundServiceManager.ts
 │   │   │       └── BatteryMonitor.ts
 │   │   ├── store/
 │   │   │   ├── usePressureStore.ts
 │   │   │   ├── useWeatherStore.ts
 │   │   │   ├── useAlertStore.ts
 │   │   │   ├── useUserStore.ts
 │   │   │   └── useContributionStore.ts
 │   │   ├── hooks/
 │   │   │   ├── useBarometer.ts
 │   │   │   ├── useLocation.ts
 │   │   │   ├── useWeather.ts
 │   │   │   ├── useAlerts.ts
 │   │   │   └── useBatteryImpact.ts
 │   │   ├── utils/
 │   │   │   ├── constants.ts
 │   │   │   ├── pressureUtils.ts
 │   │   │   ├── dateUtils.ts
 │   │   │   ├── permissionUtils.ts
 │   │   │   └── deviceCapabilities.ts
 │   │   ├── types/
 │   │   │   ├── pressure.ts
 │   │   │   ├── weather.ts
 │   │   │   ├── alert.ts
 │   │   │   ├── location.ts
 │   │   │   └── user.ts
 │   │   └── theme/
 │   │       ├── colors.ts
 │   │       ├── typography.ts
 │   │       ├── spacing.ts
 │   │       └── index.ts
 │   ├── assets/
 │   │   ├── fonts/
 │   │   ├── images/
 │   │   └── animations/
 │   ├── __tests__/
 │   ├── app.json                  # MUST register plugins here
 │   ├── app.config.js             # Dynamic config referencing plugins/
 │   ├── babel.config.js
 │   ├── metro.config.js           # MUST include hermes bigint polyfill config
 │   ├── tsconfig.json
 │   └── package.json
 │
 ├── cloud/                         # Firebase Cloud Functions backend
 │   ├── functions/
 │   │   ├── src/
 │   │   │   ├── index.ts
 │   │   │   ├── ingest/
 │   │   │   │   ├── pressureIngest.ts
 │   │   │   │   └── validators.ts
 │   │   │   ├── aggregation/
 │   │   │   │   ├── spatialAggregator.ts
 │   │   │   │   ├── anomalyDetector.ts
 │   │   │   │   └── thresholdEngine.ts
 │   │   │   ├── alerts/
 │   │   │   │   ├── alertDispatcher.ts
 │   │   │   │   ├── alertTemplates.ts
 │   │   │   │   └── polygonBroadcast.ts
 │   │   │   ├── weather/
 │   │   │   │   ├── weatherFetcher.ts
 │   │   │   │   └── weatherCache.ts
 │   │   │   ├── fusion/
 │   │   │   │   ├── dataFusionEngine.ts
 │   │   │   │   ├── floodRiskScorer.ts
 │   │   │   │   └── gisService.ts
 │   │   │   ├── ml/
 │   │   │   │   ├── modelInference.ts
 │   │   │   │   └── trainingDataExporter.ts
 │   │   │   ├── cleanup/
 │   │   │   │   └── ephemeralDataPurger.ts
 │   │   │   ├── dashboard/
 │   │   │   │   ├── realtimeApi.ts
 │   │   │   │   ├── historicalApi.ts
 │   │   │   │   └── adminAuth.ts
 │   │   │   └── utils/
 │   │   │       ├── h3Utils.ts
 │   │   │       ├── firestoreHelpers.ts
 │   │   │       └── logger.ts
 │   │   ├── package.json
 │   │   └── tsconfig.json
 │   ├── firestore.rules
 │   ├── firestore.indexes.json
 │   ├── storage.rules
 │   └── firebase.json
 │
 ├── dashboard/                     # Next.js Professional Dashboard
 │   ├── src/
 │   │   ├── app/
 │   │   │   ├── layout.tsx
 │   │   │   ├── page.tsx
 │   │   │   ├── dashboard/
 │   │   │   │   ├── page.tsx
 │   │   │   │   ├── replay/page.tsx
 │   │   │   │   └── broadcast/page.tsx
 │   │   │   └── api/
 │   │   ├── components/
 │   │   │   ├── HexMap.tsx
 │   │   │   ├── PressureHeatmap.tsx
 │   │   │   ├── FloodRiskOverlay.tsx
 │   │   │   ├── PolygonDrawTool.tsx
 │   │   │   ├── TimeSlider.tsx
 │   │   │   └── AlertBroadcastPanel.tsx
 │   │   ├── hooks/
 │   │   ├── services/
 │   │   └── types/
 │   ├── package.json
 │   └── tsconfig.json
 │
 ├── ml/                            # Python ML training
 │   ├── notebooks/
 │   ├── src/
 │   │   ├── data_pipeline.py
 │   │   ├── feature_engineering.py
 │   │   ├── model.py
 │   │   ├── train.py
 │   │   └── export_tflite.py
 │   ├── data/
 │   ├── models/
 │   ├── requirements.txt
 │   └── README.md
 │
 ├── docs/
 │   ├── PRD.md
 │   ├── DEVELOPMENT_PLAN.md        # THIS FILE
 │   ├── API_CONTRACTS.md
 │   ├── DATA_MODELS.md
 │   ├── AI_AGENT_RUNBOOK.md        # Step-by-step execution guide
 │   └── ARCHITECTURE_DIAGRAMS.md
 │
 ├── .github/workflows/
 │   ├── ci-app.yml
 │   ├── ci-cloud.yml
 │   └── ci-dashboard.yml
 │
 ├── .eslintrc.js
 ├── .prettierrc
 ├── README.md
 └── package.json                   # Root workspace (monorepo)
```

---

## Phase 0 — Project Bootstrap & DevOps Foundation (Week 1)

**Goal:** A running, buildable, deployable monorepo with CI/CD, linting, and an empty but navigable app shell.

### 0.1 — Monorepo Initialization

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 0.1.1 | Initialize Git repo | `git init`, `.gitignore` (node_modules, android/build, ios/Pods, .env, *.keystore, `google-services.json`) | Repo created, `.gitignore` covers all platforms, **NO secrets committed** |
| 0.1.2 | Set up monorepo workspaces | Root `package.json` with `workspaces: ["app", "cloud/functions", "dashboard"]`. Use yarn workspaces. | `yarn install` from root installs all deps |
| 0.1.3 | Configure ESLint + Prettier | Shared `.eslintrc.js` (TypeScript + React/React Native rules), `.prettierrc`. Extend `@typescript-eslint/recommended`. | `yarn lint` passes on empty project |
| 0.1.4 | Configure TypeScript | Root `tsconfig.base.json` with shared compiler options. Each workspace extends it. Strict mode enabled. | `tsc --noEmit` passes for all workspaces |

### 0.2 — React Native App Scaffold

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 0.2.1 | Initialize Expo bare workflow | `npx -y create-expo-app@latest ./app --template bare-minimum`. Install `expo-dev-client`. | App builds and runs on Android emulator (emulator only for Phase 0 UI checks) |
| 0.2.2 | Install core RN dependencies | `react-native-maps`, `react-navigation` (stack + tabs), `zustand`, `react-native-gesture-handler`, `react-native-reanimated`, `@react-native-firebase/app`, `@react-native-firebase/messaging`, `@react-native-firebase/firestore`, `@react-native-firebase/auth`, **`h3-js@^4.0.0`** (NOT v3) | All deps installed, app still builds |
| 0.2.3 | Configure React Navigation | `RootNavigator` (Stack) → `TabNavigator` (Home, Map, Contribute, Settings). Placeholder screens. | Navigation works between all 4 tabs |
| 0.2.4 | Set up theme system | `theme/colors.ts`, `typography.ts`, `spacing.ts`. Dark mode default. Alert tiers: Yellow `#F59E0B`, Orange `#F97316`, Red `#EF4444`. | Theme tokens importable, used in placeholders |
| 0.2.5 | Android Manifest prep (via Config Plugin, NOT direct edit) | Create `plugins/withPermissions.ts` that uses `withAndroidManifest` to inject: `ACCESS_FINE_LOCATION`, `ACCESS_BACKGROUND_LOCATION`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, `FOREGROUND_SERVICE_SPECIAL_USE`, `VIBRATE`, `INTERNET`, `RECEIVE_BOOT_COMPLETED`. Add `<uses-feature android:name="android.hardware.sensor.barometer" android:required="false" />`. | Manifest compiles after `npx expo prebuild`, permissions declared |
| 0.2.6 | 🚨 **CRITICAL** Register plugins in `app.json` | Add `"plugins": ["./plugins/withPermissions", "./plugins/withBarometer", "./plugins/withForegroundService", "./plugins/withHaptics"]` | Running `npx expo prebuild --clean` regenerates a working android folder with all native files intact |

### 0.3 — Firebase Project Setup

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 0.3.1 | 👤 **HUMAN-ONLY:** Create Firebase project | Create project in Firebase console. Enable Firestore (production mode), Auth (Anonymous + Google), Cloud Functions (Node 18+), Cloud Messaging. Download `google-services.json` → place in `app/android/app/`. | Firebase console shows active project, `google-services.json` present locally |
| 0.3.2 | Connect Android app to Firebase | Configure Gradle plugins in Config Plugin (`withFirebase.ts`). | `@react-native-firebase/app` initializes without errors |
| 0.3.3 | Initialize Cloud Functions | `cd cloud && firebase init functions` (TypeScript). Set up `src/index.ts` with hello-world HTTP function. Deploy and verify. | `curl <function-url>` returns 200 |
| 0.3.4 | 👤 **HUMAN-ONLY:** Deploy Firestore security rules | Write `firestore.rules` (see Phase 3 for content). Human runs `firebase deploy --only firestore:rules`. | Rules deployed, unauthorized access denied in tests |
| 0.3.5 | Deploy Firestore indexes | Composite indexes for: `pressure_readings` (h3Index + timestamp), `alerts` (h3Index + tier + timestamp), `aggregations` (h3Index + windowStart). | `firebase deploy --only firestore:indexes` succeeds |

### 0.4 — CI/CD Pipeline

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 0.4.1 | GitHub Actions: App CI | On push to `main`/PR: lint, typecheck, run unit tests for `app/`. | Green check on PRs |
| 0.4.2 | GitHub Actions: Cloud CI | On push to `main`/PR: lint, typecheck, run unit tests for `cloud/functions/`. | Green check on PRs |
| 0.4.3 | EAS Build config | Configure `eas.json` for development, preview, production. Android-only for MVP. | `eas build --platform android --profile development` succeeds |

---

## Phase 1 — Core Sensor Engine & On-Device Pipeline (Weeks 2-4)

**Goal:** The app can read the barometer, compute pressure deltas, filter false positives, and batch readings — all locally, before any cloud communication.

> 🚨 **AI AGENT WARNING:** This phase MUST be executed on a PHYSICAL Android device with a barometer. Android emulators do not expose `Sensor.TYPE_PRESSURE`. If you attempt to test on emulator, `SensorManager.getDefaultSensor(TYPE_PRESSURE)` returns `null` and you will write incorrect fallback code. STOP and ask the human operator to provide a physical device.

### 1.0 — Pure Kotlin Proof of Concept (👤 HUMAN-REQUIRED VALIDATION)

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 1.0.1 | 👤 Write standalone Kotlin PoC | Before touching React Native, human opens Android Studio → creates empty Kotlin Android app → implements `BarometerService` with `SensorManager` + foreground service. | Logcat shows batched pressure readings every 5 minutes on physical device |
| 1.0.2 | 👤 Validate on physical device | Install PoC on physical phone. Walk outside, go into an elevator, return. Verify readings are sensible (1013 hPa ± 10). | Human confirms readings look correct in Logcat |
| 1.0.3 | Archive PoC as reference | Copy the working Kotlin code into `baronet/app/native/` as the source of truth. | Files exist, committed to git |

### 1.1 — Native Barometer Module (Kotlin) + Config Plugin

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 1.1.1 | Create `native/BarometerModule.kt` | Kotlin native module extending `ReactContextBaseJavaModule`. Registers `SensorManager.getDefaultSensor(Sensor.TYPE_PRESSURE)`. Exposes: `startListening(batchIntervalMs: Int, promise: Promise)`, `stopListening()`, `isAvailable(): Promise<Boolean>`. Uses `SensorManager.registerListener(listener, sensor, samplingPeriodUs, maxReportLatencyUs)` with `maxReportLatencyUs = 300_000_000` (5 min). | Module callable from JS via `NativeModules.BarometerModule` |
| 1.1.2 | Create `native/BarometerPackage.kt` | Implements `ReactPackage`. Returns `BarometerModule` in `createNativeModules()`. | Package registerable in MainApplication |
| 1.1.3 | Implement sensor event batching | In `onSensorChanged()`, collect readings into `ArrayList<Bundle>`. Emit batch to JS via `RCTDeviceEventEmitter` event `"BarometerBatch"` every `batchIntervalMs`. Each reading: `{pressure: Float, timestamp: Long}`. | JS receives batched array every 5 min |
| 1.1.4 | Handle hardware absence gracefully | `isAvailable()` calls `PackageManager.hasSystemFeature(FEATURE_SENSOR_BAROMETER)`. Returns `false` on phones without barometer. App MUST handle this by switching to Lite mode — NEVER throw. | Returns correct boolean on both barometer-equipped and barometer-less devices |
| 1.1.5 | 🚨 **CRITICAL:** Create `plugins/withBarometer.ts` | Expo Config Plugin that: (a) uses `withProjectBuildGradle` to ensure Kotlin plugin present, (b) uses `withAppBuildGradle` to add Kotlin dependencies if needed, (c) uses `withDangerousMod` to **copy** `native/BarometerModule.kt` and `native/BarometerPackage.kt` into `android/app/src/main/java/com/baronet/` at prebuild time, (d) uses `withMainApplication` to inject `packages.add(new BarometerPackage())` into `getPackages()`. | After `npx expo prebuild --clean`, the Kotlin files exist in the android folder AND are registered in MainApplication.kt |
| 1.1.6 | 🚨 **CRITICAL:** Add package to MainApplication | Config Plugin modifies `MainApplication.kt` to include the BarometerPackage. DO NOT manually edit MainApplication — it gets overwritten on prebuild. | `NativeModules.BarometerModule` is accessible in JS runtime |

### 1.2 — JS Barometer Service Layer

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 1.2.1 | Create `BarometerService.ts` | Singleton wrapping native module. Methods: `initialize()`, `start()`, `stop()`, `onBatch(callback)`. Manages `NativeEventEmitter` subscription to `"BarometerBatch"`. Handles `isAvailable() === false` by emitting a single `{mode: 'LITE'}` event. | Service starts/stops cleanly, callbacks fire, Lite mode triggered on barometer-less devices |
| 1.2.2 | Create TypeScript types | `types/pressure.ts`: `PressureReading { pressure: number; timestamp: number; }`, `PressureBatch { readings: PressureReading[]; deviceId: string; h3Index: string; }`, `PressureDelta { deltaHPa: number; durationMs: number; startPressure: number; endPressure: number; trend: 'falling' \| 'rising' \| 'stable'; }`, `DeltaClass = 'STABLE' \| 'NOTABLE' \| 'SEVERE' \| 'EXTREME'`. | Types compile, used across services |
| 1.2.3 | Create `PressureDeltaCalculator.ts` | Takes `PressureReading[]` batch. Computes: (a) Rolling mean over last 15 min, (b) Delta vs 15-min-ago mean, (c) Rate (hPa/min). Classifies: `STABLE` (<1 hPa), `NOTABLE` (1-3), `SEVERE` (>3), `EXTREME` (>6). | Unit tests: known inputs → correct delta + class |
| 1.2.4 | Implement circular buffer | `SensorBatchManager.ts`: rolling 60-min window, max ~720 readings. O(1) append/evict. | Buffer never exceeds 720 entries |

### 1.3 — Elevation Change Filter

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 1.3.1 | Create `AltitudeTracker.ts` | Subscribe to GPS altitude (fused provider). Maintain last 15 min of altitude readings. Compute altitude delta. | Altitude readings logged |
| 1.3.2 | Create `ElevationFilter.ts` | If `altitudeDelta > 3m` over 15-min window OR accelerometer shows elevator-pattern (rapid vertical accel), tag batch as `{filteredReason: 'ELEVATION_CHANGE'}` and DO NOT upload. | Unit test: simulated elevator → filtered. Stable altitude + pressure drop → passes. |
| 1.3.3 | Integrate filter into pipeline | `BarometerService` → `PressureDeltaCalculator` → `ElevationFilter` → `DataUploader`. | Real pressure drop with stable altitude uploads. Elevator scenario does not. |

### 1.4 — Foreground Service (Kotlin)

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 1.4.1 | Create `native/BaroNetForegroundService.kt` | Kotlin `Service` extending `android.app.Service`. **MUST** set `foregroundServiceType="specialUse"` in manifest. Creates notification channel with `IMPORTANCE_LOW`. Calls `startForeground()` with a persistent notification. | Service starts, notification appears, survives backgrounding |
| 1.4.2 | Notification channel setup | `NotificationChannel` with small icon, content: "BaroNet is monitoring atmospheric pressure to protect your community." Stop action button. | Notification shows, cannot be swiped away |
| 1.4.3 | 🚨 **ANDROID 14+ COMPLIANCE** | In `AndroidManifest.xml` (via Config Plugin): declare `<uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />`. In service tag: `android:foregroundServiceType="specialUse"`. Provide `<property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="atmospheric_pressure_monitoring_for_public_safety"/>`. | App does not crash on Android 14+ devices |
| 1.4.4 | Create `native/BootReceiver.kt` | BroadcastReceiver for `BOOT_COMPLETED`. Restarts `BaroNetForegroundService` if user had monitoring enabled (flag in SharedPreferences). | Service restarts after device reboot |
| 1.4.5 | Create `plugins/withForegroundService.ts` | Config Plugin that: (a) copies `BaroNetForegroundService.kt` and `BootReceiver.kt` into android source tree, (b) adds `<service>` and `<receiver>` tags to manifest via `withAndroidManifest`, (c) registers `ForegroundServiceModule.kt` package. | After `prebuild --clean`, service + receiver are in manifest and files exist |
| 1.4.6 | Service lifecycle JS wrapper | `ForegroundServiceManager.ts`: `start()` checks permissions → starts native service → starts barometer. `stop()` reverses. | Service survives backgrounding. Restarts on boot. |
| 1.4.7 | Battery monitoring | `BatteryMonitor.ts`: use native `BatteryManager` to compute BaroNet's battery consumption. Target: <3% per 24h. | Battery impact visible in ContributionScreen |

### 1.5 — Zustand Stores

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 1.5.1 | `usePressureStore.ts` | State: `currentPressure`, `pressureHistory` (last 60 min), `currentDelta`, `deltaClassification`, `isBarometerAvailable`, `isMonitoring`, `readingsCount`. Actions: `addBatch()`, `updateDelta()`, `reset()`. | Store updates on batch, persists across screens |
| 1.5.2 | `useContributionStore.ts` | State: `totalReadings` (AsyncStorage), `todayReadings`, `batteryUsedPercent`, `contributorSince`. | Counter increments, survives restart |

---

## Phase 2 — Privacy Layer & Data Transport (Weeks 5-6)

**Goal:** Readings are anonymized on-device, converted to H3 grid, noise is added, and data is uploaded to Firebase.

> 🚨 **AI AGENT WARNING:** Use `h3-js@^4.0.0`. Version 3.x uses `BigInt` which is not natively supported by Hermes (React Native's JS engine) and will cause a red-screen crash on app launch. Do NOT use v3 unless you also ship the `@vladikstyle/bigint-polyfill` and configure it in `metro.config.js` to run before any other code.

### 2.1 — H3 Spatial Indexing (On-Device)

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 2.1.1 | Install `h3-js` v4 | `yarn workspace app add h3-js@^4.0.0`. Verify in app: `import { latLngToCell } from 'h3-js'; latLngToCell(37.7749, -122.4194, 9)` returns valid index. | Valid H3 index returned, no BigInt crash |
| 2.1.2 | Create `H3Converter.ts` | `convertToH3(lat, lng, resolution = 9): string`. Resolution 9 = ~0.1 km². **NEVER** stores or transmits raw lat/lng. | Given lat/lng → H3 string. Raw coords not persisted. |
| 2.1.3 | Create `LocationService.ts` | Uses `expo-location`. Requests `ACCESS_FINE_LOCATION` + `ACCESS_BACKGROUND_LOCATION`. Updates every 5 min (matches batch interval). Immediately converts to H3, discards raw coords. | H3 index stored, raw coords null |

### 2.2 — Differential Privacy

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 2.2.1 | Create `DifferentialPrivacy.ts` | Laplacian noise: `addNoise(pressure, epsilon = 1.0): number`. Sample from `Laplace(0, sensitivity/epsilon)` with sensitivity ≈ 0.5 hPa. | 1000 noised values of 1013.25 → mean ≈ 1013.25 ± 0.5 |
| 2.2.2 | Create `DataAnonymizer.ts` | Rotating anonymous device ID (UUID v4, rotated every 24h, stored in SecureStore). Strips PII. Packages: `{anonDeviceId, h3Index, pressureBatch (noised), timestamp, deltaClassification}`. | No PII, device ID rotates daily |

### 2.3 — Data Upload Pipeline

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 2.3.1 | Create `ApiClient.ts` | Axios instance: base URL (Cloud Function endpoint), interceptors, retry (3x exponential backoff), timeout 10s. HTTPS only. | API calls succeed, retry on transient failures |
| 2.3.2 | Create `DataUploader.ts` | Orchestrates: (1) batch from `SensorBatchManager`, (2) `ElevationFilter`, (3) `DifferentialPrivacy`, (4) `H3Converter`, (5) `DataAnonymizer`, (6) POST to cloud. Queues failures. | 200 OK on success. Failed uploads queued. |
| 2.3.3 | Offline queue with persistence | AsyncStorage for failed queue. Drain on restart/network recovery. Max 100 batches. | Kill network → queued. Restore → uploaded. |
| 2.3.4 | Upload payload schema | `{ "v": 1, "deviceId": "uuid", "h3": "89283082837ffff", "ts": 1720000000000, "readings": [{"p": 1013.2, "t": 1720000000}], "delta": {"d": -3.5, "dur": 900000, "class": "SEVERE"}, "filtered": false, "filterReason": null }` | Schema validated client + server |

---

## Phase 3 — Cloud Backend & Real-Time Aggregation (Weeks 7-9)

**Goal:** Firebase ingests pings, aggregates by H3 + time window, detects spatial correlations, triggers alerts.

> 🚨 **AI AGENT BUILD ORDER:** Build and deploy this phase BEFORE the mobile app attempts to upload. Verify every Cloud Function with `curl` before connecting the mobile app. This prevents "silent failure" debugging hell.

### 3.1 — Ingest Endpoint

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 3.1.1 | Create `pressureIngest` Cloud Function | HTTP-triggered. Accepts POST (schema 2.3.4). Validates, rate-limits (1 batch/min/device). Writes to `pressure_readings`. | Valid → 200 + Firestore doc. Invalid → 400. Rate-limited → 429. |
| 3.1.2 | Create `validators.ts` | Zod schema. Check: `h3` valid, `readings[].p` in 870-1084 hPa (Earth's range), `ts` within last 10 min, `deviceId` UUID. | Edge cases tested |
| 3.1.3 | Firestore data model | Collection: `pressure_readings`. Doc: `{deviceId, h3Index, timestamp, readings[], delta, receivedAt, processed: false}`. **TTL: 72h via Firestore TTL field policy.** | Docs written, auto-expire |
| 3.1.4 | 👤 **HUMAN-ONLY:** Deploy and test | Human runs `firebase deploy --only functions:pressureIngest`. Tests with `curl -X POST <url> -H "Content-Type: application/json" -d @test-payload.json`. | curl returns 200, doc visible in Firestore console |

### 3.2 — Spatial Aggregation Engine

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 3.2.1 | Create `spatialAggregator` Cloud Function | Firestore-triggered on new `pressure_readings` write. Groups by H3 + 5-min window. Writes `grid_aggregations`: `{h3Index, windowStart, windowEnd, deviceCount, meanPressure, meanDelta, stdDev, readings[]}`. | New reading triggers aggregation |
| 3.2.2 | Time windowing | Snap to 5-min windows (floor). Doc key: `{h3Index}_{windowStartEpoch}`. **Use Firestore transactions** for atomic updates. | Concurrent writes don't lose data |
| 3.2.3 | Neighbor grid awareness | For each cell, fetch ring-1 neighbors (`h3.gridDisk(h3Index, 1)`). | Aggregation includes neighbor data |

### 3.3 — Anomaly Detection (Rule-Based MVP)

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 3.3.1 | Create `anomalyDetector.ts` | Triggered post-aggregation. Rules: (1) Single-grid: `meanDelta < -3 hPa` AND `deviceCount >= 5` AND `stdDev < 1.5`. (2) Multi-grid: ≥3 adjacent grids with anomalies in same 10-min window. Score = weighted combo. | Known storm pattern → anomaly detected. Single elevator → no anomaly. |
| 3.3.2 | Create `thresholdEngine.ts` | Maps score to tiers: **Tier 1 (Yellow)** 0.3-0.6 (in-app map only), **Tier 2 (Orange)** 0.6-0.85 (push), **Tier 3 (Red)** 0.85-1.0 (Pressure Pulse haptic). Thresholds from Firebase Remote Config. | Correct tier per range |
| 3.3.3 | Write to `alerts` collection | `{alertId, h3Indices[], tier, score, meanDelta, deviceCount, timestamp, expiresAt, weatherContext: {}}`. | Alert doc created with all fields |

### 3.4 — Alert Dispatch

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 3.4.1 | Create `alertDispatcher.ts` | On new `alert` doc → send FCM. Use FCM Topics: each device subscribes to `h3_{h3Index}`. Send to all topics matching `h3Indices[]`. | FCM sent, devices in grids receive |
| 3.4.2 | FCM payload structure | **Data payload** (NOT notification payload, so app controls UI): `{type: 'PRESSURE_ALERT', tier: 'RED', alertId, h3Indices, delta, score, message: 'IMMEDIATE FLOOD RISK on your block.'}`. | App receives data payload, displays custom UI |
| 3.4.3 | Topic management on device | `FCMService.ts`: on start + location change, subscribe to `h3_{currentH3}` + ring-1 neighbors. Unsubscribe from previous. | Device gets alerts for current + adjacent grids |

### 3.5 — Data Cleanup

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 3.5.1 | Create `ephemeralDataPurger` | Scheduled (every 6h). Deletes `pressure_readings` where `timestamp < now - 72h`. Keeps `grid_aggregations` and `alerts` permanently. | After 72h, raw pings gone. Aggregations persist. |

### 3.6 — Firestore Security Rules (👤 HUMAN DEPLOYS)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Raw pressure readings: only Cloud Functions (admin SDK) can write
    match /pressure_readings/{docId} {
      allow read: if false;
      allow write: if false;  // Written by admin SDK in Cloud Functions
    }
    // Grid aggregations: read-only for authenticated users in that grid
    match /grid_aggregations/{docId} {
      allow read: if request.auth != null;
      allow write: if false;
    }
    // Alerts: read for authenticated users
    match /alerts/{alertId} {
      allow read: if request.auth != null;
      allow write: if false;
    }
    // User reports: write for authenticated, read for all authenticated
    match /user_reports/{reportId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.h3Index is string;
      allow update, delete: if false;
    }
    // Grid metadata: public read (static data)
    match /grid_metadata/{h3} {
      allow read: if true;
      allow write: if false;
    }
    // Weather data: authenticated read
    match /weather_data/{docId} {
      allow read: if request.auth != null;
      allow write: if false;
    }
  }
}
```

---

## Phase 4 — Weather Data Fusion & Nowcasting Engine (Weeks 10-12)

**Goal:** Integrate OpenWeatherMap and GIS data for contextualized alerts and flood risk scores.

### 4.1 — OpenWeatherMap Integration

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 4.1.0 | 👤 **HUMAN-ONLY:** Register API key | Human signs up at openweathermap.org, obtains One Call API 3.0 key. Stores via `firebase functions:secrets:set OPENWEATHER_API_KEY`. | Secret visible in Firebase console |
| 4.1.1 | Create `weatherFetcher` Cloud Function | Scheduled (every 30 min). For each active H3 grid, fetch One Call API: temp, humidity, wind, precip forecast, radar. Store in `weather_data` keyed by H3 + timestamp. | Weather data stored for active grids |
| 4.1.2 | Create `weatherCache.ts` | Cache layer. One API call covers ~25km radius → map to all H3 cells within. TTL 30 min. | Cache hit rate > 80% in dense urban |
| 4.1.3 | Client-side weather display | `WeatherApiService.ts` fetches from cloud cache (NOT directly from OpenWeather — key must not be in app). Feeds `useWeatherStore`. | HomeScreen shows temp/humidity/conditions |

### 4.2 — GIS & Elevation Data

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 4.2.1 | Create `gisService.ts` | Fetches elevation for H3 centers from OpenStreetMap / Mapbox Terrain. Computes: mean elevation, drainage class, proximity to water. Stores in `grid_metadata` (static, monthly update). | Each active grid has elevation + drainage metadata |
| 4.2.2 | Flood vulnerability scoring | Per cell: `vulnerabilityScore = f(elevation, drainageClass, proximityToWater, soilType)`. 0-1. | Low-elevation + poor-drainage cells score high |

### 4.3 — Data Fusion Engine

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 4.3.1 | Create `dataFusionEngine.ts` | On anomaly, enrich with weather + GIS. `riskScore = anomalyScore * 0.5 + weatherInstabilityScore * 0.25 + vulnerabilityScore * 0.25`. | Composite score correctly weighs layers |
| 4.3.2 | Create `floodRiskScorer.ts` | Special case: `pressure_drop + high_humidity + low_elevation + poor_drainage` → "IMMINENT FLASH FLOOD". This is the killer feature. | Mock flood scenario → alert generated |
| 4.3.3 | Update alert dispatcher | Payload includes: `weatherContext: {temp, humidity, rainProbability}`, `floodRisk: {score, factors: [...]}`. | Enriched alerts received |

---

## Phase 5 — Citizen App UI/UX (Weeks 6-12 Parallel)

**Goal:** Premium dark-mode UI that makes data intuitive and alerts unmissable.

### 5.1 — Design System

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 5.1.1 | Color palette | Dark primary `#0F172A`, surfaces `#1E293B`, accent `#3B82F6`. Tiers: Yellow `#F59E0B`, Orange `#F97316`, Red `#EF4444`, Red glow `#EF444440`. Success `#10B981`. | All in `theme/colors.ts` |
| 5.1.2 | Typography | **Use `@fontsource/inter` and `@fontsource/jetbrains-mono`** (NOT Google Fonts). Heading 600, body 400, mono for readings. Scale 12/14/16/20/24/32px. | Fonts loaded via fontsource, applied globally |
| 5.1.3 | Component library | `Button`, `Card` (glassmorphism: `rgba(30,41,59,0.7)`, `backdropFilter: blur(10px)`, border `1px solid rgba(255,255,255,0.1)`), `StatusBadge`, `LoadingSpinner` (Lottie). | Components match design system |
| 5.1.4 | Animations | `react-native-reanimated`. Shared configs: `fadeIn`, `slideUp`, `pulseGlow`, `shimmer`. | Smooth 60fps |

### 5.2 — Onboarding Flow

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 5.2.1 | Welcome screen | 3-page swipeable: (1) "Your phone can detect storms", (2) "We protect your privacy", (3) "Join the network". | Swipeable, skippable |
| 5.2.2 | Permission request flow | Sequential: (1) Location, (2) Background location, (3) Notifications. Jargon-free rationale. | All granted → home. Partial → Lite mode. |
| 5.2.3 | Hardware detection | After permissions, check barometer via `NativeModules.BarometerModule.isAvailable()`. Has barometer → "Contributor mode". No barometer → "BaroNet Lite" Receiver mode. **NEVER show an error for missing barometer.** | Correct mode assigned and stored |

### 5.3 — Home Screen

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 5.3.1 | `PressureTrendCard.tsx` | Large card: real-time graph (last 60 min), current pressure in mono font, trend arrow, gradient fill matching class. | Graph updates every batch |
| 5.3.2 | `WeatherSummaryCard.tsx` | Horizontal: temp, humidity, wind, "feels like". Lottie weather icon. | Data + icon match conditions |
| 5.3.3 | `AlertBanner.tsx` | Slides in from top. Tier-colored. Tappable → `AlertDetailScreen`. | Appears on alert, dismissable |
| 5.3.4 | `ContributionCounter.tsx` | "You've contributed 1,247 readings". Animated count-up. | Animates, matches store |
| 5.3.5 | Pull-to-refresh | Refresh weather + force upload. Shimmer loading. | Works |

### 5.4 — Map Screen

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 5.4.1 | `StormMap.tsx` | Full-screen `MapView`, Google Maps dark style JSON, centered on user. | Map renders |
| 5.4.2 | `HexGridOverlay.tsx` | Render H3 hexagons as polygons. Color by class: green/yellow/orange/red. Fetch from `grid_aggregations`. | Hexagons render, colors match data |
| 5.4.3 | `PressureGradientLayer.tsx` | Animated pressure gradient visualization. Update every 5 min. | Direction visible |
| 5.4.4 | `FloodReportMarker.tsx` | Waze-style pins, water droplet icon. Tappable. Auto-expire 6h. | Markers appear, tappable, expire |
| 5.4.5 | Map legend | Floating collapsible card. | Legend visible, collapsible |

### 5.5 — Report Screen (Waze-style)

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 5.5.1 | `ReportScreen.tsx` | Dropdown (Flooded Street, Standing Water, Road Closure, Power Outage), severity slider, optional photo, auto-location. Submit → `user_reports` with H3. | Report appears as marker on map |

### 5.6 — Contribution & Settings

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 5.6.1 | `ContributionScreen.tsx` | Total readings, weekly graph, battery gauge, rank ("Weather Guardian"), network stats. | All stats displayed |
| 5.6.2 | `SettingsScreen.tsx` | Toggles: monitoring, lite mode, notifications, units, privacy link, about. | Toggles functional, persisted |

---

## Phase 6 — Alert System & Haptic "Pressure Pulse" (Weeks 11-14)

**Goal:** Tiered alert system with signature haptic alarm.

### 6.1 — FCM Alert Handling

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 6.1.1 | `FCMService.ts` | Handle foreground, background, quit-state FCM. Parse data payload. Route to `AlertManager`. | Alerts received in all states |
| 6.1.2 | Topic subscription management | On location change: unsubscribe old H3, subscribe new H3 + ring-1. | User only gets local alerts |

### 6.2 — Tiered Alert UI

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 6.2.1 | `AlertManager.ts` | Central orchestrator: store in `useAlertStore`, determine tier, trigger UI. | Correct UI per tier |
| 6.2.2 | Tier 1 (Yellow) | Update `HexGridOverlay`. Show `AlertBanner`. No push if backgrounded. | Map updates, banner shown |
| 6.2.3 | Tier 2 (Orange) | Tier 1 + standard Android push with sound. "Storm approaching in ~1 hour." | Push with sound |
| 6.2.4 | Tier 3 (Red) | Tier 2 + full-screen `PressurePulseOverlay`: pulsing red, large warning, "View Details" / "Dismiss". Override DND if permitted. | Full-screen, unmissable |

### 6.3 — Haptic "Pressure Pulse"

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 6.3.1 | Create `native/HapticModule.kt` | Uses `Vibrator` / `VibrationEffect`. Pattern: 3 heavy pulses (200ms on, 100ms off) × 3 repetitions = 9 total. Use `VibrationEffect.createWaveform()` on Android 8+. | Distinct, urgent pattern |
| 6.3.2 | Create `plugins/withHaptics.ts` | Config Plugin that copies `HapticModule.kt`, adds `VIBRATE` permission, registers package. | Haptic module survives prebuild |
| 6.3.3 | `HapticService.ts` | `pressurePulse()` (Red), `warningBuzz()` (Orange, single short), `none()` (Yellow). | Correct haptic per tier |
| 6.3.4 | User haptic preferences | Enable/disable, intensity (low/med/high → amplitude). | Customizable |

### 6.4 — Alert Detail Screen

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 6.4.1 | `AlertDetailScreen.tsx` | Map with affected hexagons, pressure drop graph, weather context, flood risk factors, detection time, "Share Alert" deep link. | All data displayed, shareable |

---

## Phase 7 — Professional Dashboard (Web) (Weeks 13-18)

**Goal:** Web command center for emergency managers.

### 7.1 — Dashboard Setup

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 7.1.1 | Initialize Next.js | `npx create-next-app@latest ./dashboard` with TypeScript, App Router, Tailwind. | Builds on `localhost:3000` |
| 7.1.2 | Install visualization deps | `deck.gl`, `@deck.gl/geo-layers`, `mapbox-gl`, `react-map-gl`, `h3-js@^4.0.0`, `recharts`. | All installed |
| 7.1.3 | 👤 **HUMAN-ONLY:** Firebase Admin SDK | Human generates service account JSON in Firebase console → Project Settings → Service Accounts. Downloads JSON, stores as env var. | Dashboard reads Firestore via admin SDK |
| 7.1.4 | Auth system | Email/password for verified emergency managers. Roles: `viewer`, `dispatcher`, `admin`. Middleware-protected routes. | Login works, unauthorized blocked |

### 7.2 — Real-Time Atmospheric Map

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 7.2.1 | `HexMap.tsx` | Full-viewport Mapbox GL + Deck.gl `H3HexagonLayer`. Colored by `meanDelta`. Real-time via Firestore `onSnapshot`. | Hexagons render, real-time updates |
| 7.2.2 | `PressureHeatmap.tsx` | Alternative smooth heatmap. Toggle. | Both views render |
| 7.2.3 | `FloodRiskOverlay.tsx` | Toggle-able flood risk layer. Red = imminent. Hover tooltips. | Toggleable, tooltips informative |
| 7.2.4 | Real-time data pipeline | `realtimeApi.ts`: Firestore `onSnapshot` listener. Debounce 1 update/s max. | Dashboard updates within 5s |

### 7.3 — Targeted Alert Broadcasting

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 7.3.1 | `PolygonDrawTool.tsx` | Mapbox GL Draw plugin. Dispatcher draws polygon. Computes H3 cells via `h3.polygonToCells()`. Shows device count. | Polygon → H3 cells → count |
| 7.3.2 | `AlertBroadcastPanel.tsx` | Form: message, tier, expiry. "Send Alert" button calls `polygonBroadcast`. | Alert sent to polygon |
| 7.3.3 | `polygonBroadcast.ts` Cloud Function | Polygon + message + tier → compute H3 → FCM to each `h3_{index}` topic. Log in `broadcast_log`. | Broadcast sent, audit logged |

### 7.4 — Historical Replay

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 7.4.1 | `TimeSlider.tsx` | Date/time picker + play/pause/speed. Queries `grid_aggregations`. | Scrubber controls time |
| 7.4.2 | `historicalApi.ts` Cloud Function | Time range + bounds → paginated `grid_aggregations`. | Data returned for valid ranges |
| 7.4.3 | Replay animation | Auto-play 5-min windows, animating hex colors. | Storm movement visible |

---

## Phase 8 — ML Anomaly Detection & Model Training (Weeks 14-20)

**Goal:** Replace rule-based detection with trained ML model.

### 8.1 — Training Data Pipeline

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 8.1.1 | `trainingDataExporter.ts` | Cloud Function exports labeled `grid_aggregations` to Cloud Storage CSV. Labels: `storm`, `no_storm`, `elevator_noise`. | CSV with correct labels |
| 8.1.2 | Historical weather data ingestion | Backfill `weather_data` using NOAA Storm Events + OpenWeather historical. Label grids with actual storms. | 10,000+ labeled time windows |

### 8.2 — Model Development (Python)

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 8.2.1 | Feature engineering | Per grid-window: `meanDelta`, `stdDev`, `deviceCount`, `maxDelta`, `deltaRate`, `neighborMeanDelta`, `temp`, `humidity`, `dewPoint`, `elevation`, `drainageClass`. | Feature matrix created |
| 8.2.2 | Model architecture | Isolation Forest (unsupervised) + Random Forest (supervised) ensemble. Output: anomaly probability 0-1. | Trained, accuracy > 85% |
| 8.2.3 | Model evaluation | Precision/Recall/F1 on hold-out. Target: Precision > 90%, Recall > 80%. | Metrics meet targets |
| 8.2.4 | Export to TFLite + serialized cloud model | `.tflite` for on-device (future). Serialized model for Cloud Function. | Files generated |

### 8.3 — Cloud ML Integration

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 8.3.1 | `modelInference.ts` | Replace rule-based `anomalyDetector` with ML inference. Load serialized model in Cloud Function. Output: `anomalyScore` 0-1. | ML scores replace rules |
| 8.3.2 | A/B testing framework | Run rule + ML in parallel. Log both. Compare retrospectively. | Both running, comparison logged |
| 8.3.3 | Model retraining pipeline | Monthly scheduled: export → retrain (Vertex AI) → deploy. | Auto-retrains monthly |

---

## Phase 9 — Testing, Security Audit & Performance (Weeks 18-22)

### 9.1 — Unit Testing

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 9.1.1 | Sensor services tests | `PressureDeltaCalculator`: known sequences → correct deltas. `ElevationFilter`: elevator/hill/stable scenarios. `DifferentialPrivacy`: noise distribution. | 100% coverage on critical services |
| 9.1.2 | Cloud function tests | `spatialAggregator`: mock Firestore, test math. `anomalyDetector`: storm/no-storm/noise. `alertDispatcher`: verify payloads. | All tested with mocks |
| 9.1.3 | Store tests | Zustand: state transitions, persistence, edge cases. | All stores tested |

### 9.2 — Integration Testing

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 9.2.1 | End-to-end alert pipeline | Simulate: phone → upload → aggregation → anomaly → alert → push → haptic. Use Firebase Emulator Suite. | Full pipeline in emulator |
| 9.2.2 | Multi-device simulation | Script simulates N devices with coordinated pressure drops. Verify tier assignment. | 50 devices → correct Tier 3 |
| 9.2.3 | Dashboard integration | Verify Firestore → dashboard data flow. Verify polygon broadcast reaches test devices. | Dashboard reflects within 5s |

### 9.3 — Security Audit

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 9.3.1 | Firestore rules review | Test with emulator + security rules framework. | All unauthorized access fails |
| 9.3.2 | API security | Rate limiting, validation, HTTPS. Verify no API key in client. | Penetration test passes |
| 9.3.3 | Privacy audit | Audit script scans Firestore for PII. Verify: no raw lat/lng, noise applied, IDs rotate, data expires. | Zero PII in cloud |
| 9.3.4 | Dependency audit | `npm audit` all workspaces. Fix high/critical. | Zero high/critical |

### 9.4 — Performance Optimization

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 9.4.1 | Battery profiling | 24h test with Android Battery Historian. Optimize if > 3%. | Impact < 3% / 24h |
| 9.4.2 | App startup time | Cold start < 2s to interactive. Lazy load non-critical screens. | Cold start < 2s |
| 9.4.3 | Cloud Function latency | `pressureIngest` → `alertDispatcher` < 10s. | Alert latency < 10s |
| 9.4.4 | Map rendering | 1000+ hexagons: `useMemo`, virtualization, LOD. 60fps on mid-range. | 60fps with 1000 hexes |

---

## Phase 10 — Pilot Deployment & Iteration (Weeks 20-24)

### 10.1 — Pilot Preparation

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 10.1.1 | Select pilot location | Flood-prone area: campus, coastal neighborhood, river-adjacent town. Partner with local emergency management. | Location selected, partnership established |
| 10.1.2 | 👤 **HUMAN-ONLY:** Internal beta | Upload APK to Google Play Internal Testing track. 10-20 team devices. 1 week monitoring. | Stable over 1 week |
| 10.1.3 | Seed the network | If low barometer density, deploy 5-10 ESP32 IoT barometer nodes. | Minimum coverage achieved |

### 10.2 — Closed Beta

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 10.2.1 | Recruit 50-100 beta testers | Students, residents. Onboarding guide. | 50+ active devices |
| 10.2.2 | Monitor data quality | Dashboard: reasonable readings, aggregation working, false positive rate. | < 5% false positive on Tier 2+ |
| 10.2.3 | Collect user feedback | In-app form (Google Forms). Battery impact, alert usefulness, UI clarity. | 20+ responses |

### 10.3 — Validation & Iteration

| # | Subtask | Detail | Acceptance Criteria |
|---|---|---|---|
| 10.3.1 | Retrospective storm analysis | Real storm: compare BaroNet detection vs NWS. Target: 15-30 min earlier. | 1+ real storm detected earlier |
| 10.3.2 | Bug fixes & iteration | Top 5 user issues. Crashlytics reports. | Crash-free rate > 99% |
| 10.3.3 | Performance tuning | Adjust thresholds on real data. Calibrate ML. Update tier scoring. | FP rate -50% from initial |
| 10.3.4 | Public beta / Open Testing | Move to Google Play Open Testing. | App available on Play Store (beta) |

---

## Data Models & Schema Reference

### Firestore Collections

#### `pressure_readings` (TTL: 72 hours)
```json
{
  "deviceId": "string",
  "h3Index": "string",
  "timestamp": "Timestamp",
  "readings": [{"p": 1013.2, "t": 1720000000}],
  "delta": {
    "d": -3.5,
    "dur": 900000,
    "class": "STABLE|NOTABLE|SEVERE|EXTREME"
  },
  "filtered": false,
  "filterReason": null,
  "receivedAt": "Timestamp",
  "processed": false
}
```

#### `grid_aggregations`
```json
{
  "id": "{h3Index}_{windowStartEpoch}",
  "h3Index": "string",
  "windowStart": "Timestamp",
  "windowEnd": "Timestamp",
  "deviceCount": 5,
  "meanPressure": 1010.5,
  "meanDelta": -3.2,
  "maxDelta": -4.1,
  "stdDev": 0.8,
  "deltaRate": -0.2,
  "neighborData": [{"h3Index": "string", "meanDelta": -2.8, "deviceCount": 3}]
}
```

#### `alerts`
```json
{
  "alertId": "string",
  "h3Indices": ["string"],
  "tier": "YELLOW|ORANGE|RED",
  "score": 0.92,
  "meanDelta": -5.2,
  "deviceCount": 15,
  "timestamp": "Timestamp",
  "expiresAt": "Timestamp",
  "weatherContext": {"temp": 32, "humidity": 85, "rainProbability": 0.9, "windSpeed": 12},
  "floodRisk": {"score": 0.88, "factors": ["low_elevation", "poor_drainage"]},
  "source": "AUTOMATED|DISPATCHER",
  "broadcastPolygon": null
}
```

#### `grid_metadata` (Static, monthly update)
```json
{
  "h3Index": "string",
  "elevation": 12.5,
  "drainageClass": "EXCELLENT|GOOD|MODERATE|POOR|VERY_POOR",
  "proximityToWater": 150,
  "soilType": "clay",
  "vulnerabilityScore": 0.75,
  "lastUpdated": "Timestamp"
}
```

#### `weather_data` (TTL: 24 hours)
```json
{
  "h3Index": "string",
  "timestamp": "Timestamp",
  "temp": 32.5,
  "humidity": 85,
  "dewPoint": 29.1,
  "windSpeed": 5.2,
  "windDirection": 180,
  "rainProbability": 0.7,
  "conditions": "clouds",
  "source": "OPENWEATHER"
}
```

#### `user_reports` (TTL: 24 hours)
```json
{
  "reportId": "string",
  "h3Index": "string",
  "type": "FLOODED_STREET|STANDING_WATER|ROAD_CLOSURE|POWER_OUTAGE",
  "severity": 2,
  "photoUrl": null,
  "timestamp": "Timestamp",
  "expiresAt": "Timestamp",
  "upvotes": 0
}
```

---

## API Contract Reference

### Mobile App → Cloud Functions

#### `POST /ingestPressure`
```json
// Request
{
  "v": 1,
  "deviceId": "550e8400-e29b-41d4-a716-446655440000",
  "h3": "89283082837ffff",
  "ts": 1720000000000,
  "readings": [{"p": 1013.2, "t": 1720000000}, {"p": 1013.1, "t": 1720000005}],
  "delta": {"d": -3.5, "dur": 900000, "class": "SEVERE"},
  "filtered": false,
  "filterReason": null
}
// Response: 200 OK | 400 Bad Request | 429 Rate Limited
```

#### `GET /weather?h3={h3Index}`
```json
{
  "temp": 32.5, "humidity": 85, "dewPoint": 29.1,
  "windSpeed": 5.2, "conditions": "clouds",
  "rainProbability": 0.7, "updatedAt": 1720000000000
}
```

#### `POST /report`
```json
{
  "h3": "89283082837ffff",
  "type": "FLOODED_STREET",
  "severity": 2,
  "photoBase64": "..."
}
```

### Dashboard → Cloud Functions

#### `GET /dashboard/realtime?bounds={geoBounds}`
Response: SSE stream of `grid_aggregations` within bounds.

#### `GET /dashboard/history?start={ts}&end={ts}&bounds={geoBounds}`
Response: Paginated historical `grid_aggregations`.

#### `POST /dashboard/broadcast`
```json
{
  "polygon": {"type": "Polygon", "coordinates": ["..."]},
  "message": "Evacuate Zone A immediately",
  "tier": "RED",
  "expiresInMinutes": 60
}
```

---

## Risk Register

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| Low adoption / cold start | High | Critical | Hybrid value (weather API fallback), IoT seed nodes, campus pilot |
| Battery drain complaints | Medium | High | Hardware batching, <3% target, transparent battery dashboard |
| False positive alerts | Medium | High | Tiered confidence, spatial correlation, ML model, configurable thresholds |
| Google Play background location policy rejection | Medium | High | Foreground service with persistent notification, clear permission rationale |
| Hermes engine incompatibility with h3-js BigInt | **Mitigated** | Medium | **Use h3-js v4.x (no BigInt). Do NOT use v3.** |
| Firebase costs at scale | Low (MVP) | Medium | Firestore TTL, aggressive caching, batch writes |
| Barometer sensor calibration drift | Low | Medium | Relative deltas, differential privacy absorbs minor drift |
| Android OEM battery optimization killing service | Medium | Medium | Foreground notification, OEM-specific user guide |
| **Expo prebuild wiping native code** | **Mitigated** | **Critical** | **All native code injected via Config Plugins, NOT direct edits** |
| **Android 14+ ForegroundService SecurityException** | **Mitigated** | **Critical** | **Declare `FOREGROUND_SERVICE_SPECIAL_USE` + `foregroundServiceType="specialUse"`** |

---

> **NOTE FOR AI AGENTS:** Always reference this plan by phase and subtask number (e.g., "Phase 1, Task 1.1.3"). The [PRD](file:///home/delta/main_app/docs/PRD.md) contains the product vision; this document contains the implementation specification. When in doubt, the acceptance criteria in this document are the source of truth for "done."
>
> **If you are an AI agent and feel tempted to substitute a simpler solution (e.g., "just use react-native-sensors"), STOP. That substitution is the reason previous attempts failed. Follow this plan literally.**
