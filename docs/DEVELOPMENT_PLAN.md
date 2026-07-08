# 🏗️ BARONET — Master Development Plan
## Comprehensive Architecture & Implementation Blueprint
**Reference:** [PRD.md](file:///home/delta/main_app/docs/PRD.md)
**Tech Stack:** React Native (Expo bare workflow) · Firebase · Node.js Cloud Functions · H3-js · OpenWeather API

---

## Table of Contents
1. [Technology Decisions & Rationale](#1-technology-decisions--rationale)
2. [Repository Structure](#2-repository-structure)
3. [Phase 0 — Project Bootstrap & DevOps Foundation](#phase-0--project-bootstrap--devops-foundation-week-1)
4. [Phase 1 — Core Sensor Engine & On-Device Pipeline](#phase-1--core-sensor-engine--on-device-pipeline-weeks-2-4)
5. [Phase 2 — Privacy Layer & Data Transport](#phase-2--privacy-layer--data-transport-weeks-5-6)
6. [Phase 3 — Cloud Backend & Real-Time Aggregation](#phase-3--cloud-backend--real-time-aggregation-weeks-7-9)
7. [Phase 4 — Weather Data Fusion & Nowcasting Engine](#phase-4--weather-data-fusion--nowcasting-engine-weeks-10-12)
8. [Phase 5 — Citizen App UI/UX](#phase-5--citizen-app-uiux-weeks-6-12-parallel)
9. [Phase 6 — Alert System & Haptic "Pressure Pulse"](#phase-6--alert-system--haptic-pressure-pulse-weeks-11-14)
10. [Phase 7 — Professional Dashboard (Web)](#phase-7--professional-dashboard-web-weeks-13-18)
11. [Phase 8 — ML Anomaly Detection & Model Training](#phase-8--ml-anomaly-detection--model-training-weeks-14-20)
12. [Phase 9 — Testing, Security Audit & Performance](#phase-9--testing-security-audit--performance-weeks-18-22)
13. [Phase 10 — Pilot Deployment & Iteration](#phase-10--pilot-deployment--iteration-weeks-20-24)
14. [Data Models & Schema Reference](#data-models--schema-reference)
15. [API Contract Reference](#api-contract-reference)
16. [Risk Register](#risk-register)

---

## 1. Technology Decisions & Rationale

| Layer | Technology | Rationale |
|---|---|---|
| **Mobile App** | React Native (Expo bare workflow) | Cross-platform potential; bare workflow needed for native module access (barometer, foreground service, haptics). |
| **Native Modules** | `react-native-sensors`, custom Java/Kotlin bridge | Direct access to `Sensor.TYPE_PRESSURE`, `SensorManager`, hardware batching API. |
| **Foreground Service** | Custom Native Module (Kotlin) | Android requires a Foreground Service with persistent notification for continuous background sensor access. React Native has no built-in support; must bridge to native Kotlin code. |
| **Spatial Indexing** | `h3-js` (Uber H3 library) | On-device lat/lng to H3 hex grid conversion. Resolution 9 (~0.1 km2) for privacy. |
| **Backend** | Firebase (Firestore, Cloud Functions, FCM) | Real-time database, serverless functions, built-in push notifications. Ideal for MVP speed. |
| **Stream Processing** | Firebase Cloud Functions (trigger-based), migrate to Kafka in Phase 3+ | Event-driven aggregation. Kafka for scale later. |
| **Weather API** | OpenWeatherMap One Call API 3.0 | Provides temperature, humidity, radar, hourly forecasts. Free tier sufficient for MVP. |
| **GIS/Elevation** | OpenStreetMap Overpass API + Mapbox Terrain-RGB tiles | Digital Elevation Models for flood vulnerability scoring. |
| **Maps** | `react-native-maps` (Google Maps provider) | Pressure gradient visualization, storm maps, hex grid overlays. |
| **ML** | TensorFlow Lite (on-device) + Python/TF on Cloud Functions | Edge: simple threshold filters. Cloud: spatial anomaly detection model. |
| **State Management** | Zustand | Lightweight, performant, minimal boilerplate vs Redux. |
| **Navigation** | React Navigation v6+ | Industry standard for React Native. |
| **Notifications** | `@react-native-firebase/messaging` (FCM) | Push notifications, topic-based targeting by H3 grid. |
| **Charts** | `react-native-chart-kit` or `victory-native` | Pressure trend graphs, contribution stats. |
| **Auth** | Firebase Auth (Anonymous + Google Sign-In) | Anonymous by default for privacy; optional Google for profile/gamification. |
| **Professional Dashboard** | Next.js + Deck.gl + Mapbox GL JS | Web-based; Deck.gl for H3 hex layer rendering at county scale. |
| **CI/CD** | GitHub Actions + EAS Build (Expo) | Automated builds, linting, testing, OTA updates. |

---

## 2. Repository Structure

```
baronet/
├── app/                          # React Native app (Expo bare workflow)
│   ├── android/                  # Android native project
│   │   └── app/src/main/java/com/baronet/
│   │       ├── BarometerModule.kt          # Native barometer sensor bridge
│   │       ├── BarometerPackage.kt         # React Native package registration
│   │       ├── ForegroundServiceModule.kt  # Foreground service native module
│   │       └── HapticModule.kt             # Custom haptic patterns
│   ├── ios/                      # iOS native project (future)
│   ├── src/
│   │   ├── app/                  # App entry, providers, navigation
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
│   │   │   ├── HomeScreen.tsx              # Main dashboard
│   │   │   ├── MapScreen.tsx               # Neighborhood Storm Map
│   │   │   ├── AlertDetailScreen.tsx       # Full-screen alert view
│   │   │   ├── ContributionScreen.tsx      # Gamification / battery stats
│   │   │   ├── SettingsScreen.tsx          # Permissions, lite mode toggle
│   │   │   ├── OnboardingScreen.tsx        # Permission request flow
│   │   │   └── ReportScreen.tsx            # Waze-style manual reports
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── StatusBadge.tsx
│   │   │   │   └── LoadingSpinner.tsx
│   │   │   ├── home/
│   │   │   │   ├── PressureTrendCard.tsx   # Real-time pressure graph
│   │   │   │   ├── WeatherSummaryCard.tsx  # Temp/humidity from API
│   │   │   │   ├── AlertBanner.tsx         # Tier 1/2/3 banners
│   │   │   │   └── ContributionCounter.tsx # "1,247 readings" widget
│   │   │   ├── map/
│   │   │   │   ├── StormMap.tsx            # MapView with hex overlays
│   │   │   │   ├── HexGridOverlay.tsx      # H3 hex polygon renderer
│   │   │   │   ├── PressureGradientLayer.tsx
│   │   │   │   └── FloodReportMarker.tsx   # User-reported flood pins
│   │   │   └── alerts/
│   │   │       ├── PressurePulseOverlay.tsx # Full-screen red alert
│   │   │       └── TieredAlertCard.tsx     # Yellow/Orange/Red cards
│   │   ├── services/
│   │   │   ├── barometer/
│   │   │   │   ├── BarometerService.ts     # JS-side sensor management
│   │   │   │   ├── PressureDeltaCalculator.ts # delta-P computation & thresholds
│   │   │   │   ├── ElevationFilter.ts      # Elevator/hill false-positive filter
│   │   │   │   └── SensorBatchManager.ts   # Batching logic (5-min windows)
│   │   │   ├── location/
│   │   │   │   ├── LocationService.ts      # GPS access (fused provider)
│   │   │   │   ├── H3Converter.ts          # lat/lng to H3 index (Resolution 9)
│   │   │   │   └── AltitudeTracker.ts      # GPS altitude for elevator filter
│   │   │   ├── privacy/
│   │   │   │   ├── DifferentialPrivacy.ts  # Add Laplacian noise to readings
│   │   │   │   └── DataAnonymizer.ts       # Strip PII, generate anon device ID
│   │   │   ├── network/
│   │   │   │   ├── ApiClient.ts            # Axios/fetch wrapper for cloud
│   │   │   │   ├── DataUploader.ts         # Batch upload to Firebase
│   │   │   │   └── WeatherApiService.ts    # OpenWeatherMap integration
│   │   │   ├── notifications/
│   │   │   │   ├── FCMService.ts           # Firebase Cloud Messaging handler
│   │   │   │   ├── HapticService.ts        # Pressure Pulse haptic patterns
│   │   │   │   └── AlertManager.ts         # Tiered alert logic (Yellow/Orange/Red)
│   │   │   └── foreground/
│   │   │       ├── ForegroundServiceManager.ts  # Start/stop foreground service
│   │   │       └── BatteryMonitor.ts            # Track and report battery impact
│   │   ├── store/
│   │   │   ├── usePressureStore.ts         # Zustand store: pressure readings
│   │   │   ├── useWeatherStore.ts          # Zustand store: API weather data
│   │   │   ├── useAlertStore.ts            # Zustand store: active alerts
│   │   │   ├── useUserStore.ts             # Zustand store: user prefs, auth
│   │   │   └── useContributionStore.ts     # Zustand store: gamification stats
│   │   ├── hooks/
│   │   │   ├── useBarometer.ts             # Hook: subscribe to pressure readings
│   │   │   ├── useLocation.ts              # Hook: current H3 grid + altitude
│   │   │   ├── useWeather.ts               # Hook: OpenWeather data
│   │   │   ├── useAlerts.ts                # Hook: listen for FCM alerts
│   │   │   └── useBatteryImpact.ts         # Hook: battery % used by BaroNet
│   │   ├── utils/
│   │   │   ├── constants.ts                # Thresholds, H3 resolution, intervals
│   │   │   ├── pressureUtils.ts            # hPa conversions, trend analysis
│   │   │   ├── dateUtils.ts
│   │   │   ├── permissionUtils.ts          # Runtime permission helpers
│   │   │   └── deviceCapabilities.ts       # Check barometer hardware presence
│   │   ├── types/
│   │   │   ├── pressure.ts                 # PressureReading, PressureDelta, etc.
│   │   │   ├── weather.ts                  # WeatherData, Forecast, etc.
│   │   │   ├── alert.ts                    # AlertTier, AlertPayload, etc.
│   │   │   ├── location.ts                 # H3Index, GridCell, etc.
│   │   │   └── user.ts                     # UserProfile, DeviceCapability, etc.
│   │   └── theme/
│   │       ├── colors.ts                   # Color palette (dark mode default)
│   │       ├── typography.ts               # Font scales
│   │       ├── spacing.ts                  # Spacing tokens
│   │       └── index.ts                    # Theme export
│   ├── assets/
│   │   ├── fonts/
│   │   ├── images/
│   │   └── animations/                     # Lottie files for weather states
│   ├── __tests__/
│   │   ├── services/
│   │   ├── components/
│   │   └── utils/
│   ├── app.json
│   ├── babel.config.js
│   ├── metro.config.js
│   ├── tsconfig.json
│   └── package.json
│
├── cloud/                         # Firebase Cloud Functions backend
│   ├── functions/
│   │   ├── src/
│   │   │   ├── index.ts                    # Function exports
│   │   │   ├── ingest/
│   │   │   │   ├── pressureIngest.ts       # HTTP endpoint: receive batch pings
│   │   │   │   └── validators.ts           # Input validation & sanitization
│   │   │   ├── aggregation/
│   │   │   │   ├── spatialAggregator.ts    # Aggregate by H3 grid + time window
│   │   │   │   ├── anomalyDetector.ts      # Detect correlated pressure drops
│   │   │   │   └── thresholdEngine.ts      # Tier 1/2/3 confidence scoring
│   │   │   ├── alerts/
│   │   │   │   ├── alertDispatcher.ts      # FCM topic-based push to H3 grids
│   │   │   │   ├── alertTemplates.ts       # Notification content templates
│   │   │   │   └── polygonBroadcast.ts     # Pro dashboard: polygon-targeted alerts
│   │   │   ├── weather/
│   │   │   │   ├── weatherFetcher.ts       # Scheduled: pull OpenWeather data
│   │   │   │   └── weatherCache.ts         # Cache API responses in Firestore
│   │   │   ├── fusion/
│   │   │   │   ├── dataFusionEngine.ts     # Merge pressure + weather + GIS
│   │   │   │   ├── floodRiskScorer.ts      # Compute per-grid flood risk score
│   │   │   │   └── gisService.ts           # OpenStreetMap elevation lookups
│   │   │   ├── ml/
│   │   │   │   ├── modelInference.ts       # Run TF model on aggregated data
│   │   │   │   └── trainingDataExporter.ts # Export labeled data for retraining
│   │   │   ├── cleanup/
│   │   │   │   └── ephemeralDataPurger.ts  # Scheduled: delete raw pings after 72h
│   │   │   ├── dashboard/
│   │   │   │   ├── realtimeApi.ts          # WebSocket/SSE for pro dashboard
│   │   │   │   ├── historicalApi.ts        # Query past storm replays
│   │   │   │   └── adminAuth.ts            # Role-based access for pro users
│   │   │   └── utils/
│   │   │       ├── h3Utils.ts              # Server-side H3 helpers
│   │   │       ├── firestoreHelpers.ts
│   │   │       └── logger.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── firestore.rules
│   ├── firestore.indexes.json
│   ├── storage.rules
│   └── firebase.json
│
├── dashboard/                     # Professional Dashboard (Next.js web app)
│   ├── src/
│   │   ├── app/                   # Next.js App Router
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx           # Login / landing
│   │   │   ├── dashboard/
│   │   │   │   ├── page.tsx       # Main dashboard view
│   │   │   │   ├── replay/
│   │   │   │   │   └── page.tsx   # Historical replay
│   │   │   │   └── broadcast/
│   │   │   │       └── page.tsx   # Targeted alert broadcasting
│   │   │   └── api/               # Next.js API routes (proxy to Firebase)
│   │   ├── components/
│   │   │   ├── HexMap.tsx         # Deck.gl H3HexagonLayer
│   │   │   ├── PressureHeatmap.tsx
│   │   │   ├── FloodRiskOverlay.tsx
│   │   │   ├── PolygonDrawTool.tsx
│   │   │   ├── TimeSlider.tsx     # Historical replay scrubber
│   │   │   └── AlertBroadcastPanel.tsx
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types/
│   ├── package.json
│   └── tsconfig.json
│
├── ml/                            # ML model training (Python)
│   ├── notebooks/
│   │   ├── 01_data_exploration.ipynb
│   │   ├── 02_feature_engineering.ipynb
│   │   └── 03_model_training.ipynb
│   ├── src/
│   │   ├── data_pipeline.py
│   │   ├── feature_engineering.py
│   │   ├── model.py               # Anomaly detection model definition
│   │   ├── train.py
│   │   └── export_tflite.py       # Export for on-device inference
│   ├── data/
│   ├── models/
│   ├── requirements.txt
│   └── README.md
│
├── docs/
│   ├── PRD.md                     # Product Requirements Document
│   ├── DEVELOPMENT_PLAN.md        # THIS FILE
│   ├── API_CONTRACTS.md
│   ├── DATA_MODELS.md
│   └── ARCHITECTURE_DIAGRAMS.md
│
├── .github/
│   └── workflows/
│       ├── ci-app.yml             # Lint + test mobile app
│       ├── ci-cloud.yml           # Lint + test cloud functions
│       └── ci-dashboard.yml       # Lint + test dashboard
│
├── .eslintrc.js
├── .prettierrc
├── README.md
└── package.json                   # Root workspace (monorepo)
```

---

## Phase 0 — Project Bootstrap & DevOps Foundation (Week 1)

**Goal:** A running, buildable, deployable monorepo with CI/CD, linting, and empty but navigable app shell.

### 0.1 — Monorepo Initialization
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 0.1.1 | Initialize Git repo | `git init`, `.gitignore` (node_modules, android/build, ios/Pods, .env, *.keystore) | Repo created, `.gitignore` covers all platforms |
| 0.1.2 | Set up monorepo workspaces | Root `package.json` with `workspaces: ["app", "cloud/functions", "dashboard"]`. Use npm/yarn workspaces. | `yarn install` from root installs all deps |
| 0.1.3 | Configure ESLint + Prettier | Shared `.eslintrc.js` (TypeScript + React/React Native rules), `.prettierrc`. Extend `@typescript-eslint/recommended`. | `yarn lint` passes on empty project |
| 0.1.4 | Configure TypeScript | Root `tsconfig.base.json` with shared compiler options. Each workspace extends it. Strict mode enabled. | `tsc --noEmit` passes for all workspaces |

### 0.2 — React Native App Scaffold
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 0.2.1 | Initialize Expo bare workflow | `npx -y create-expo-app@latest ./app --template bare-minimum`. Install `expo-dev-client`. | App builds and runs on Android emulator |
| 0.2.2 | Install core RN dependencies | `react-native-maps`, `react-navigation` (stack + bottom tabs), `zustand`, `react-native-gesture-handler`, `react-native-reanimated`, `@react-native-firebase/app`, `@react-native-firebase/messaging`, `@react-native-firebase/firestore`, `@react-native-firebase/auth` | All deps installed, app still builds |
| 0.2.3 | Configure React Navigation | Set up `RootNavigator` (Stack) -> `TabNavigator` (Home, Map, Contribute, Settings). Create placeholder screens. | Can navigate between all 4 tabs |
| 0.2.4 | Set up theme system | Create `theme/colors.ts`, `typography.ts`, `spacing.ts`. Dark mode as default. Design tokens for alert tiers (Yellow: `#F59E0B`, Orange: `#F97316`, Red: `#EF4444`). | Theme tokens importable and used in placeholder screens |
| 0.2.5 | Android Manifest prep | Add permissions: `ACCESS_FINE_LOCATION`, `ACCESS_BACKGROUND_LOCATION`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, `VIBRATE`, `INTERNET`, `RECEIVE_BOOT_COMPLETED`. Add `<uses-feature android:name="android.hardware.sensor.barometer" android:required="false" />`. | Manifest compiles, permissions declared |

### 0.3 — Firebase Project Setup
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 0.3.1 | Create Firebase project | Create project in Firebase console. Enable Firestore (production mode), Authentication (Anonymous + Google), Cloud Functions (Node 18+), Cloud Messaging. | Firebase console shows active project |
| 0.3.2 | Connect Android app to Firebase | Download `google-services.json`, place in `app/android/app/`. Configure Gradle plugins. | `@react-native-firebase/app` initializes without errors |
| 0.3.3 | Initialize Cloud Functions | `cd cloud && firebase init functions` (TypeScript). Set up `src/index.ts` with a hello-world HTTP function. Deploy and verify. | `curl <function-url>` returns 200 |
| 0.3.4 | Configure Firestore security rules | Write initial `firestore.rules`: deny all reads/writes except from authenticated Cloud Functions service account. User-facing reads limited to their own grid's alerts. | Rules deployed, unauthorized access denied in tests |
| 0.3.5 | Set up Firestore indexes | Create composite indexes for: `pressure_readings` (h3Index + timestamp), `alerts` (h3Index + tier + timestamp), `aggregations` (h3Index + windowStart). | Indexes deployed |

### 0.4 — CI/CD Pipeline
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 0.4.1 | GitHub Actions: App CI | On push to `main`/PR: lint, typecheck, run unit tests for `app/`. | Green check on PRs |
| 0.4.2 | GitHub Actions: Cloud CI | On push to `main`/PR: lint, typecheck, run unit tests for `cloud/functions/`. | Green check on PRs |
| 0.4.3 | EAS Build config | Configure `eas.json` for development, preview, and production build profiles. Android-only for MVP. | `eas build --platform android --profile development` succeeds |

---

## Phase 1 — Core Sensor Engine & On-Device Pipeline (Weeks 2-4)

**Goal:** The app can read the barometer, compute pressure deltas, filter false positives, and batch readings — all locally, before any cloud communication.

### 1.1 — Native Barometer Module (Kotlin)
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 1.1.1 | Create `BarometerModule.kt` | Kotlin native module that registers `SensorManager.getDefaultSensor(Sensor.TYPE_PRESSURE)`. Expose methods: `startListening(batchIntervalMs: Int)`, `stopListening()`. Use `SensorManager.registerListener()` with `maxReportLatencyUs` for hardware batching. | Module registered, callable from JS |
| 1.1.2 | Create `BarometerPackage.kt` | React Native package to register the native module. Add to `MainApplication.kt` `getPackages()`. | `NativeModules.BarometerModule` accessible in JS |
| 1.1.3 | Implement sensor event batching | In `onSensorChanged()`, collect readings into a `List<PressureReading>`. Emit batch to JS via `RCTDeviceEventEmitter` every `batchIntervalMs` (default: 5 minutes). Each reading: `{ pressure: Float, timestamp: Long }`. | JS receives batched array of readings every 5 min |
| 1.1.4 | Handle hardware batching API | Use `registerListener(listener, sensor, samplingPeriodUs, maxReportLatencyUs)`. Set `maxReportLatencyUs = 300_000_000` (5 min). This lets the sensor chip batch readings and only wake the main CPU at the batch interval. | `adb shell dumpsys sensorservice` confirms batched delivery |
| 1.1.5 | Implement hardware capability check | `deviceCapabilities.ts`: Call `PackageManager.hasSystemFeature(PackageManager.FEATURE_SENSOR_BAROMETER)`. Expose as `NativeModules.BarometerModule.isAvailable(): Promise<boolean>`. | Returns `true` on phones with barometer, `false` otherwise |

### 1.2 — JS Barometer Service Layer
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 1.2.1 | Create `BarometerService.ts` | Singleton service that wraps the native module. Methods: `initialize()`, `start()`, `stop()`, `onBatch(callback)`. Manages native event subscription lifecycle. | Service starts/stops cleanly, callbacks fire |
| 1.2.2 | Create TypeScript types | `types/pressure.ts`: `PressureReading { pressure: number; timestamp: number; }`, `PressureBatch { readings: PressureReading[]; deviceId: string; h3Index: string; }`, `PressureDelta { deltaHPa: number; durationMs: number; startPressure: number; endPressure: number; trend: 'falling' \| 'rising' \| 'stable'; }` | Types compile, used across services |
| 1.2.3 | Create `PressureDeltaCalculator.ts` | Takes a `PressureReading[]` batch. Computes: (a) Rolling mean over last 15 min, (b) Delta between current mean and 15-min-ago mean, (c) Rate of change (hPa/min). Classifies: `STABLE` (<1 hPa), `NOTABLE` (1-3 hPa), `SEVERE` (>3 hPa), `EXTREME` (>6 hPa). | Unit tests: given known inputs, outputs correct delta and classification |
| 1.2.4 | Implement circular buffer for readings | `SensorBatchManager.ts`: Maintains a rolling window of the last 60 minutes of readings in memory (circular buffer, max ~720 readings at 5s intervals). Efficient O(1) append/evict. | Buffer never exceeds 720 entries; oldest entries evicted |

### 1.3 — Elevation Change Filter (Anti-False-Positive)
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 1.3.1 | Create `AltitudeTracker.ts` | Subscribe to GPS altitude updates (fused location provider). Maintain last 15 min of altitude readings. Compute altitude delta. | Altitude readings logged and stored |
| 1.3.2 | Create `ElevationFilter.ts` | Logic: If `altitudeDelta > 3 meters` over the same 15 min window as a pressure delta, tag the batch as `{ filteredReason: 'ELEVATION_CHANGE' }` and do NOT upload. Also check accelerometer for rapid vertical motion patterns (elevator detection). | Unit test: simulated elevator ride (30m altitude gain in 60s) -> batch filtered out. Simulated stable altitude + pressure drop -> batch passes filter. |
| 1.3.3 | Integrate filter into pipeline | `BarometerService` -> `PressureDeltaCalculator` -> `ElevationFilter` -> (if passes) -> `DataUploader`. Clear data flow. | End-to-end: real pressure drop with stable altitude triggers upload. Elevator scenario does not. |

### 1.4 — Foreground Service (Kotlin)
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 1.4.1 | Create `ForegroundServiceModule.kt` | Kotlin `Service` extending `android.app.Service`. Creates persistent notification channel ("BaroNet is monitoring weather"). Starts as `startForeground()`. Ensures app process is not killed by OS. | Service starts, notification appears in shade |
| 1.4.2 | Notification channel setup | Create `NotificationChannel` with `IMPORTANCE_LOW` (no sound, small icon). Content: "BaroNet is monitoring atmospheric pressure to protect your community." with stop button. | Notification shows, can be swiped but not dismissed |
| 1.4.3 | Service lifecycle management | `ForegroundServiceManager.ts` (JS): `start()` checks permissions -> starts native service -> starts barometer listener. `stop()` reverses. Handle `onDestroy()` gracefully. Auto-restart on device boot via `BOOT_COMPLETED` broadcast receiver. | Service survives app backgrounding. Restarts on boot. |
| 1.4.4 | Battery monitoring | `BatteryMonitor.ts`: Use `react-native-device-info` or native `BatteryManager` to compute BaroNet's battery consumption. Calculate: `batteryAtServiceStart - batteryNow` normalized by time. Target: <3% per 24h. | Battery impact visible in ContributionScreen |

### 1.5 — Zustand Stores for Sensor Data
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 1.5.1 | `usePressureStore.ts` | State: `currentPressure`, `pressureHistory` (last 60 min), `currentDelta`, `deltaClassification`, `isBarometerAvailable`, `isMonitoring`, `readingsCount` (gamification). Actions: `addBatch()`, `updateDelta()`, `reset()`. | Store updates on each batch, persists across screens |
| 1.5.2 | `useContributionStore.ts` | State: `totalReadings` (persisted via AsyncStorage), `todayReadings`, `batteryUsedPercent`, `contributorSince`. | Counter increments, survives app restart |

---

## Phase 2 — Privacy Layer & Data Transport (Weeks 5-6)

**Goal:** Readings are anonymized on-device, converted to H3 grid coordinates, noise is added, and data is securely uploaded to Firebase.

### 2.1 — H3 Spatial Indexing (On-Device)
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 2.1.1 | Install `h3-js` | Add `h3-js` to app dependencies. Verify it works in React Native (may need polyfills for `BigInt` on Hermes). | `h3.latLngToCell(37.7749, -122.4194, 9)` returns valid H3 index |
| 2.1.2 | Create `H3Converter.ts` | Function: `convertToH3(lat: number, lng: number, resolution: number = 9): string`. Resolution 9 = ~0.1 km2 hexagons. Never stores or transmits raw lat/lng. | Given lat/lng, returns H3 string. Raw coords not persisted. |
| 2.1.3 | Create `LocationService.ts` | Uses `expo-location` or `@react-native-community/geolocation`. Requests `ACCESS_FINE_LOCATION` + `ACCESS_BACKGROUND_LOCATION`. Gets location update every 5 min (matching batch interval). Immediately converts to H3 and discards raw coords. | Location updates arrive, H3 index stored, raw coords null |

### 2.2 — Differential Privacy
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 2.2.1 | Create `DifferentialPrivacy.ts` | Implements Laplacian noise injection. Function: `addNoise(pressure: number, epsilon: number = 1.0): number`. Adds noise sampled from `Laplace(0, sensitivity/epsilon)` where sensitivity is the max change one individual can cause (approx 0.5 hPa). | Noise magnitude is small enough to preserve trend detection but prevents exact altitude inference. Unit test: 1000 noised values of 1013.25 have mean approx 1013.25 +/- 0.5 |
| 2.2.2 | Create `DataAnonymizer.ts` | Generates a rotating anonymous device ID (UUID v4, rotated every 24h, stored in SecureStore). Strips any PII. Packages data as: `{ anonDeviceId, h3Index, pressureBatch (noised), timestamp, deltaClassification }`. | No PII in output. Device ID rotates daily. |

### 2.3 — Data Upload Pipeline
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 2.3.1 | Create `ApiClient.ts` | Axios instance with: base URL (Cloud Function endpoint), request/response interceptors, retry logic (3 retries with exponential backoff), timeout (10s). HTTPS only. | API calls succeed, retry on transient failures |
| 2.3.2 | Create `DataUploader.ts` | Orchestrates the upload pipeline: (1) Get batch from `SensorBatchManager`, (2) Run through `ElevationFilter`, (3) Apply `DifferentialPrivacy` to each reading, (4) Get `H3Converter` result, (5) Package via `DataAnonymizer`, (6) POST to cloud ingest endpoint. Queue failed uploads for retry on next batch. | Successful upload returns 200. Failed uploads queued and retried. |
| 2.3.3 | Offline queue with persistence | Use AsyncStorage to persist failed upload queue. On app restart or network recovery, drain the queue. Max queue size: 100 batches (prevent storage bloat). | Kill network -> batch queued. Restore network -> batch uploaded from queue |
| 2.3.4 | Upload payload schema | Define exact JSON schema: `{ "v": 1, "deviceId": "uuid", "h3": "89283082837ffff", "ts": 1720000000000, "readings": [{"p": 1013.2, "t": 1720000000}], "delta": {"d": -3.5, "dur": 900000, "class": "SEVERE"}, "filtered": false, "filterReason": null }` | Schema validated on both client and server |

---

## Phase 3 — Cloud Backend & Real-Time Aggregation (Weeks 7-9)

**Goal:** Firebase ingests pressure pings, aggregates them by H3 grid and time window, detects spatial correlations, and triggers alerts.

### 3.1 — Ingest Endpoint
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 3.1.1 | Create `pressureIngest` Cloud Function | HTTP-triggered function. Accepts POST with payload from 2.3.4. Validates schema (reject malformed). Rate-limits per device ID (max 1 batch/min). Writes to Firestore `pressure_readings` collection. | Valid payload -> 200 + Firestore doc created. Invalid -> 400. Rate-limited -> 429. |
| 3.1.2 | Create `validators.ts` | Joi/Zod schema validation. Check: `h3` is valid H3 index, `readings[].p` is between 870-1084 hPa (Earth's recorded range), `ts` is within last 10 min (reject replays), `deviceId` is UUID format. | All edge cases tested: out-of-range pressure, future timestamps, invalid H3 |
| 3.1.3 | Firestore data model for raw pings | Collection: `pressure_readings`. Document: `{ deviceId, h3Index, timestamp, readings[], delta, receivedAt, processed: false }`. TTL: Auto-delete after 72 hours (use Firestore TTL policy). | Documents written and auto-expire |

### 3.2 — Spatial Aggregation Engine
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 3.2.1 | Create `spatialAggregator` Cloud Function | Firestore-triggered (on new `pressure_readings` write). Groups readings by H3 index + 5-minute time window. Writes to `grid_aggregations` collection: `{ h3Index, windowStart, windowEnd, deviceCount, meanPressure, meanDelta, stdDev, readings[] }`. | New reading triggers aggregation. Multiple devices in same grid/window -> single aggregation doc updated |
| 3.2.2 | Implement time windowing | Snap timestamps to 5-minute windows (floor to nearest 5 min). Aggregation doc key: `{h3Index}_{windowStartEpoch}`. Use Firestore transactions for atomic updates. | Concurrent writes to same window don't lose data |
| 3.2.3 | Neighbor grid awareness | For each H3 cell, also fetch aggregations from its 6 neighbors (`h3.gridDisk(h3Index, 1)`). This enables detecting pressure gradients moving across neighborhoods. | Aggregation includes neighbor data |

### 3.3 — Anomaly Detection (Rule-Based MVP)
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 3.3.1 | Create `anomalyDetector.ts` | Triggered after aggregation update. Rules: (1) **Single-grid anomaly**: `meanDelta < -3 hPa` AND `deviceCount >= 5` AND `stdDev < 1.5` (consensus). (2) **Multi-grid anomaly**: >= 3 adjacent grids all have single-grid anomalies within the same 10-min window. Score: weighted combination of delta magnitude, device count, spatial spread. | Known storm pattern (mock data) -> anomaly detected. Single elevator -> no anomaly. |
| 3.3.2 | Create `thresholdEngine.ts` | Maps anomaly score to alert tiers: **Tier 1 (Yellow)**: score 0.3-0.6 -> update in-app map only. **Tier 2 (Orange)**: score 0.6-0.85 -> push notification. **Tier 3 (Red)**: score 0.85-1.0 -> "Pressure Pulse" haptic alarm + full-screen override. Thresholds are configurable via Firebase Remote Config. | Correct tier assigned for each score range |
| 3.3.3 | Write to `alerts` collection | On anomaly confirmation: `{ alertId, h3Indices[], tier, score, meanDelta, deviceCount, timestamp, expiresAt, weatherContext: {} }`. | Alert doc created with all fields |

### 3.4 — Alert Dispatch
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 3.4.1 | Create `alertDispatcher.ts` | On new `alert` doc write -> send FCM message. Use **FCM Topics**: each device subscribes to topic `h3_{h3Index}`. Send to all topics matching the alert's `h3Indices[]`. | FCM message sent, devices in affected grids receive it |
| 3.4.2 | FCM payload structure | Data payload (not notification payload, so app controls UI): `{ type: 'PRESSURE_ALERT', tier: 'RED', alertId: 'xxx', h3Indices: [...], delta: -5.2, score: 0.92, message: 'IMMEDIATE FLOOD RISK on your block.' }` | App receives data payload, can display custom UI |
| 3.4.3 | Topic management on device | `FCMService.ts`: On app start and on each location update, subscribe to `h3_{currentH3}` and its ring-1 neighbors. Unsubscribe from previous topics when user moves. | Device receives alerts for current and adjacent grid cells |

### 3.5 — Data Cleanup
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 3.5.1 | Create `ephemeralDataPurger` | Scheduled Cloud Function (runs every 6 hours). Deletes all `pressure_readings` docs where `timestamp < now - 72h`. Keeps `grid_aggregations` and `alerts` permanently for historical analysis. | After 72h, raw pings gone. Aggregations persist. |

---

## Phase 4 — Weather Data Fusion & Nowcasting Engine (Weeks 10-12)

**Goal:** Integrate OpenWeatherMap and GIS data to contextualize pressure anomalies and compute flood risk scores.

### 4.1 — OpenWeatherMap Integration
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 4.1.1 | Create `weatherFetcher` Cloud Function | Scheduled (every 30 min). For each active H3 grid (has recent readings), fetch OpenWeather One Call API: temp, humidity, wind, precipitation forecast, radar. Store in `weather_data` collection keyed by H3 + timestamp. | Weather data fetched and stored for all active grids |
| 4.1.2 | Create `weatherCache.ts` | Cache layer to avoid redundant API calls. One API call covers ~25km radius -> map to all H3 cells within that radius. TTL: 30 min. | Cache hit rate > 80% in dense urban areas |
| 4.1.3 | Client-side weather display | `WeatherApiService.ts` in app: Fetch weather from cloud cache (not directly from OpenWeather, to avoid API key exposure). Feed to `useWeatherStore`. | HomeScreen shows temp, humidity, conditions from API |

### 4.2 — GIS & Elevation Data
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 4.2.1 | Create `gisService.ts` | Fetches elevation data for H3 grid centers from OpenStreetMap / Mapbox Terrain API. Computes: mean elevation, drainage class (from land-use data), proximity to water bodies. Stores in `grid_metadata` collection (static, updated monthly). | Each active grid has elevation + drainage metadata |
| 4.2.2 | Flood vulnerability scoring | For each H3 cell: `vulnerabilityScore = f(elevation, drainageClass, proximityToWater, soilType)`. Score 0-1. Stored in `grid_metadata`. | Low-elevation, poor-drainage cells score high |

### 4.3 — Data Fusion Engine
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 4.3.1 | Create `dataFusionEngine.ts` | On anomaly detection, enrich with: (1) Weather context (is the air mass unstable? Is rain predicted?), (2) GIS vulnerability (is this grid flood-prone?). Compute **composite risk score**: `riskScore = anomalyScore * 0.5 + weatherInstabilityScore * 0.25 + vulnerabilityScore * 0.25`. | Composite score correctly weighs all three layers |
| 4.3.2 | Create `floodRiskScorer.ts` | Special case of fusion: `pressure_drop + high_humidity + low_elevation + poor_drainage` -> "IMMINENT FLASH FLOOD". This is the BaroNet killer feature. | Known flood-scenario mock data -> "IMMINENT FLASH FLOOD" alert generated |
| 4.3.3 | Update alert dispatcher | Alert payload now includes: `weatherContext: { temp, humidity, rainProbability }`, `floodRisk: { score, factors: ['low_elevation', 'poor_drainage'] }`. | Enriched alerts received by app with full context |

---

## Phase 5 — Citizen App UI/UX (Weeks 6-12, Parallel)

**Goal:** Build a stunning, premium dark-mode UI that makes atmospheric data intuitive and life-saving alerts unmissable.

### 5.1 — Design System & Theme
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 5.1.1 | Color palette | Dark mode primary: `#0F172A` (slate-900). Surfaces: `#1E293B`. Accent: Electric Blue `#3B82F6`. Alert tiers: Yellow `#F59E0B`, Orange `#F97316`, Red `#EF4444`, Red glow: `#EF444440`. Success: `#10B981`. | All colors defined in `theme/colors.ts` |
| 5.1.2 | Typography | Use Inter (Google Fonts). Heading: 600 weight. Body: 400. Mono (pressure readings): JetBrains Mono. Scale: 12/14/16/20/24/32px. | Fonts loaded and applied globally |
| 5.1.3 | Component library | Build `Button`, `Card` (glassmorphism: `background: rgba(30,41,59,0.7)`, `backdropFilter: blur(10px)`, border: `1px solid rgba(255,255,255,0.1)`), `StatusBadge`, `LoadingSpinner` (Lottie). | Components render correctly, match design system |
| 5.1.4 | Animations setup | Install `react-native-reanimated`. Create shared animation configs: `fadeIn`, `slideUp`, `pulseGlow` (for alert cards), `shimmer` (for loading states). | Animations smooth at 60fps |

### 5.2 — Onboarding Flow
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 5.2.1 | Welcome screen | 3-page swipeable intro: (1) "Your phone can detect storms" with barometer animation, (2) "We protect your privacy" with H3 grid visualization, (3) "Join the network" with contributor count. | Swipeable, skippable, beautiful transitions |
| 5.2.2 | Permission request flow | Sequential, jargon-free permission requests: (1) Location ("We need this to know which neighborhood to protect"), (2) Background location ("Keep monitoring even when you close the app"), (3) Notifications ("We'll alert you when severe weather is approaching"). Each with clear deny/allow. | All permissions granted -> proceeds to home. Partial -> BaroNet Lite mode |
| 5.2.3 | Hardware detection | After permissions, check barometer. **Has barometer**: "Great! Your phone is now a weather station." -> Contributor mode. **No barometer**: "Your phone can still receive alerts. Switching to BaroNet Lite." -> Receiver mode. | Correct mode assigned and stored |

### 5.3 — Home Screen
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 5.3.1 | `PressureTrendCard.tsx` | Large card with real-time pressure graph (last 60 min). X-axis: time, Y-axis: hPa. Current pressure in large mono font. Trend arrow (up rising, right stable, down falling). Gradient fill under line matching trend (blue=stable, yellow=notable, red=severe). | Graph updates every batch. Smooth line rendering. |
| 5.3.2 | `WeatherSummaryCard.tsx` | Horizontal card: temperature, humidity, wind, "feels like". Weather icon (Lottie animation: sun, clouds, rain, storm). Data from `useWeatherStore`. | Correct data displayed, icon matches conditions |
| 5.3.3 | `AlertBanner.tsx` | Conditionally rendered at top of HomeScreen. Slides in from top with spring animation. Colors match tier. Yellow: info icon. Orange: warning icon. Red: pulsing glow border + danger icon. Tappable -> `AlertDetailScreen`. | Banner appears on alert, dismissable, navigates correctly |
| 5.3.4 | `ContributionCounter.tsx` | Small widget: "You've contributed **1,247** readings to protect your city." Animated count-up on first render. | Counter shows, animates, matches store value |
| 5.3.5 | Pull-to-refresh | Refresh weather data + force a pressure reading upload. Show shimmer loading states. | Pull-to-refresh works, data updates |

### 5.4 — Map Screen
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 5.4.1 | `StormMap.tsx` | Full-screen `MapView` (Google Maps, dark style). Centered on user's current location. Custom dark map style JSON. | Map renders with dark theme |
| 5.4.2 | `HexGridOverlay.tsx` | Render H3 hexagons on map as colored polygons. Color by `deltaClassification`: green (stable), yellow (notable), orange (severe), red (extreme). Fetch grid data from cloud `grid_aggregations`. | Hexagons render, colors match data |
| 5.4.3 | `PressureGradientLayer.tsx` | Animated visualization showing pressure gradient direction/speed (like a weather radar, but for pressure). Update every 5 min. | Visual direction of pressure change visible |
| 5.4.4 | `FloodReportMarker.tsx` | Waze-style pins from user reports. Icon: water droplet. Tappable for details. Automatically expire after 6 hours. | Markers appear, tappable, expire |
| 5.4.5 | Map legend | Floating card with color legend for hex grid colors and icon meanings. Collapsible. | Legend visible, collapsible |

### 5.5 — Report Screen (Waze-style)
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 5.5.1 | `ReportScreen.tsx` | Form: dropdown (Flooded Street, Standing Water, Road Closure, Power Outage), severity slider, optional photo, auto-fills location. Submit -> write to `user_reports` in Firestore with H3 index. | Report submitted, appears as marker on map for other users |

### 5.6 — Contribution & Settings Screens
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 5.6.1 | `ContributionScreen.tsx` | Full gamification dashboard: total readings, weekly graph, battery impact gauge (circular progress), contributor rank ("Weather Guardian"), network stats (total contributors in your city). | All stats displayed, motivating UI |
| 5.6.2 | `SettingsScreen.tsx` | Toggles: monitoring on/off, lite mode, notification preferences (by tier), units (hPa/inHg/mmHg), privacy info link, about/licenses. | All toggles functional, preferences persisted |

---

## Phase 6 — Alert System & Haptic "Pressure Pulse" (Weeks 11-14)

**Goal:** Build the tiered alert system with the signature "Pressure Pulse" haptic alarm for life-threatening events.

### 6.1 — FCM Alert Handling
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 6.1.1 | `FCMService.ts` | Handle foreground, background, and quit-state FCM messages. Parse data payload. Route to `AlertManager`. | Alerts received in all app states |
| 6.1.2 | Topic subscription management | On location change: unsubscribe old H3 topics, subscribe new H3 + ring-1 neighbors. Use `messaging().subscribeToTopic()`. | User only receives alerts for their current area |

### 6.2 — Tiered Alert UI
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 6.2.1 | `AlertManager.ts` | Central alert orchestrator. On incoming alert: (1) Store in `useAlertStore`, (2) Determine tier, (3) Trigger appropriate UI response. | Correct UI triggered for each tier |
| 6.2.2 | Tier 1 (Yellow) response | Update `HexGridOverlay` colors. Show `AlertBanner` on HomeScreen (dismissable). No push notification if app is backgrounded. | Map updates, subtle banner shown |
| 6.2.3 | Tier 2 (Orange) response | Everything in Tier 1 + standard Android push notification with sound. Notification text: "Storm approaching your area in ~1 hour. [Tier details]." | Push notification received with sound |
| 6.2.4 | Tier 3 (Red) response | Everything in Tier 2 + full-screen `PressurePulseOverlay.tsx`: pulsing red screen, large warning text, animated weather icon, "View Details" and "Dismiss" buttons. Override DND if possible. | Full-screen overlay appears, unmissable |

### 6.3 — Haptic "Pressure Pulse"
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 6.3.1 | Create `HapticModule.kt` | Kotlin native module using Android `Vibrator` / `VibrationEffect` API. Implement custom pattern: 3 heavy pulses (200ms on, 100ms off) repeated 3 times = 9 total pulses. Use `VibrationEffect.createWaveform()` for Android 8+. | Haptic pattern is distinct and urgent |
| 6.3.2 | Create `HapticService.ts` | JS wrapper. Methods: `pressurePulse()` (Red tier), `warningBuzz()` (Orange tier, single short vibration), `none()` (Yellow tier). | Correct haptic for each tier |
| 6.3.3 | User haptic preferences | Settings: Enable/disable haptics, haptic intensity (low/medium/high -> adjust amplitude in `VibrationEffect`). | User can customize haptic experience |

### 6.4 — Alert Detail Screen
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 6.4.1 | `AlertDetailScreen.tsx` | Full detail view: map showing affected hexagons, pressure drop graph, weather context (temp, humidity, rain probability), flood risk factors, time of detection, "Share Alert" button (deep link). | All data displayed, shareable |

---

## Phase 7 — Professional Dashboard (Web) (Weeks 13-18)

**Goal:** Build a web-based command center for emergency managers with real-time atmospheric visualization and targeted alert broadcasting.

### 7.1 — Dashboard Setup
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 7.1.1 | Initialize Next.js project | `npx -y create-next-app@latest ./dashboard` with TypeScript, App Router, Tailwind (for web dashboard only). | Dashboard builds and runs on `localhost:3000` |
| 7.1.2 | Install visualization deps | `deck.gl`, `@deck.gl/geo-layers` (H3HexagonLayer), `mapbox-gl`, `react-map-gl`, `h3-js`, `recharts`. | All deps installed |
| 7.1.3 | Firebase Admin SDK | Server-side Firebase Admin for authenticated access to Firestore. Set up service account. | Dashboard can read/write Firestore from server |
| 7.1.4 | Auth system | Email/password login for verified emergency managers. Role-based access: `viewer`, `dispatcher`, `admin`. Middleware-protected routes. | Login works, unauthorized users blocked |

### 7.2 — Real-Time Atmospheric Map
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 7.2.1 | `HexMap.tsx` | Full-viewport Mapbox GL map + Deck.gl `H3HexagonLayer`. Each hexagon colored by current `meanDelta` from `grid_aggregations`. Real-time updates via Firestore `onSnapshot`. | Map renders hexagons, colors update in real-time |
| 7.2.2 | `PressureHeatmap.tsx` | Alternative view: smooth heatmap interpolated from hex grid data. Toggle between hex and heatmap views. | Both views render correctly |
| 7.2.3 | `FloodRiskOverlay.tsx` | Toggle-able layer showing flood risk scores. Red hexagons = imminent risk. Orange = elevated. Tooltip on hover: risk score, contributing factors. | Overlay toggleable, tooltips informative |
| 7.2.4 | Real-time data pipeline | `realtimeApi.ts` Cloud Function: WebSocket or Firestore `onSnapshot` listener feeding dashboard with latest `grid_aggregations` and `alerts`. Debounce to max 1 update/second. | Dashboard updates within 5 seconds of new data |

### 7.3 — Targeted Alert Broadcasting
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 7.3.1 | `PolygonDrawTool.tsx` | Mapbox GL Draw plugin. Dispatcher draws a polygon on the map. System computes all H3 cells within the polygon (`h3.polygonToCells()`). Shows device count in selected area. | Polygon drawn, H3 cells computed, device count shown |
| 7.3.2 | `AlertBroadcastPanel.tsx` | Form: message text, severity tier, optional expiry time. "Send Alert" button. Calls `polygonBroadcast` Cloud Function which sends FCM to all H3 topics in the polygon. | Alert sent, devices in polygon receive it |
| 7.3.3 | `polygonBroadcast.ts` Cloud Function | Receives polygon + message + tier. Computes H3 cells, sends FCM to each `h3_{index}` topic. Logs broadcast in `broadcast_log` collection for audit trail. | Broadcast sent, audit logged |

### 7.4 — Historical Replay
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 7.4.1 | `TimeSlider.tsx` | Scrubber component: date/time picker + playback controls (play, pause, speed). Queries `grid_aggregations` for selected time window. | Scrubber controls time, map updates to historical data |
| 7.4.2 | `historicalApi.ts` Cloud Function | Query: given time range + geographic bounds, return all `grid_aggregations` snapshots. Paginated. | Data returned for any valid historical range |
| 7.4.3 | Replay animation | Auto-play: step through 5-minute windows, animating hex colors to show storm progression across the map. | Storm movement visible as animated hex color changes |

---

## Phase 8 — ML Anomaly Detection & Model Training (Weeks 14-20)

**Goal:** Replace rule-based anomaly detection with a trained ML model for higher accuracy and fewer false positives.

### 8.1 — Training Data Pipeline
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 8.1.1 | `trainingDataExporter.ts` | Cloud Function: exports labeled `grid_aggregations` to Cloud Storage as CSV. Labels: `storm` (confirmed by weather station retrospective), `no_storm`, `elevator_noise`. | CSV exported with correct labels |
| 8.1.2 | Historical weather data ingestion | Backfill `weather_data` collection using NOAA Storm Events Database + OpenWeather historical API. Label H3 grids where storms actually occurred. | Labeled dataset of 10,000+ time windows |

### 8.2 — Model Development (Python)
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 8.2.1 | Feature engineering | Features per grid-window: `meanDelta`, `stdDev`, `deviceCount`, `maxDelta`, `deltaRate`, `neighborMeanDelta`, `temp`, `humidity`, `dewPoint`, `elevation`, `drainageClass`. | Feature matrix created |
| 8.2.2 | Model architecture | Isolation Forest (unsupervised) + Random Forest (supervised) ensemble. Isolation Forest catches novel anomalies; Random Forest classifies known patterns. Output: anomaly probability 0-1. | Model trained, accuracy > 85% on test set |
| 8.2.3 | Model evaluation | Precision/Recall/F1 on hold-out test set. Target: Precision > 90% (avoid false alarms), Recall > 80% (don't miss real storms). | Metrics meet targets |
| 8.2.4 | Export to TensorFlow Lite | Convert trained model to `.tflite` for potential on-device inference (future). Export full model for Cloud Function inference. | `.tflite` file generated, cloud model serialized |

### 8.3 — Cloud ML Integration
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 8.3.1 | `modelInference.ts` | Replace rule-based `anomalyDetector` with ML model inference. Load serialized model in Cloud Function. Run inference on each new `grid_aggregation`. Output: `anomalyScore` (0-1). | ML-based scores replace rule-based scores |
| 8.3.2 | A/B testing framework | Run rule-based and ML-based detection in parallel. Log both scores. Compare accuracy retrospectively. Gradually shift traffic to ML. | Both systems running, comparison logged |
| 8.3.3 | Model retraining pipeline | Monthly scheduled Cloud Function: export new labeled data, trigger retraining (Cloud Build or Vertex AI), deploy updated model. | Model auto-retrains monthly |

---

## Phase 9 — Testing, Security Audit & Performance (Weeks 18-22)

**Goal:** Comprehensive testing, security hardening, and performance optimization before pilot launch.

### 9.1 — Unit Testing
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 9.1.1 | Sensor services tests | `PressureDeltaCalculator`: test with known pressure sequences -> correct deltas. `ElevationFilter`: test elevator, hill, stable scenarios. `DifferentialPrivacy`: test noise distribution properties. | 100% coverage on critical services |
| 9.1.2 | Cloud function tests | `spatialAggregator`: mock Firestore, test aggregation math. `anomalyDetector`: test with storm/no-storm/noise scenarios. `alertDispatcher`: verify FCM payloads. | All functions tested with mocks |
| 9.1.3 | Store tests | Zustand stores: test state transitions, persistence, edge cases (empty batches, missing data). | All stores tested |

### 9.2 — Integration Testing
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 9.2.1 | End-to-end alert pipeline | Simulate: phone generates pressure drop -> uploads to cloud -> aggregation -> anomaly -> alert -> push notification -> haptic. Use Firebase Emulator Suite for local testing. | Full pipeline works in emulator |
| 9.2.2 | Multi-device simulation | Script that simulates N devices sending coordinated pressure drops to test spatial correlation. Verify correct alert tier assignment. | 50 simulated devices -> correct Tier 3 alert |
| 9.2.3 | Dashboard integration | Verify real-time data flow from Firestore to dashboard hex map. Verify polygon broadcast reaches test devices. | Dashboard reflects live data within 5s |

### 9.3 — Security Audit
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 9.3.1 | Firestore rules review | Verify: no unauthorized reads/writes possible. Test with Firebase Emulator + security rules test framework. | All unauthorized access attempts fail |
| 9.3.2 | API security | Rate limiting, input validation, HTTPS enforcement. Verify no API key exposure in client app (OpenWeather key only in Cloud Functions). | Penetration test passes |
| 9.3.3 | Privacy audit | Verify: no raw lat/lng in Firestore, differential privacy noise applied, device IDs rotate, data auto-expires. Run audit script that scans all Firestore collections for PII. | Zero PII found in cloud storage |
| 9.3.4 | Dependency audit | `npm audit` on all workspaces. Fix all high/critical vulnerabilities. | Zero high/critical vulnerabilities |

### 9.4 — Performance Optimization
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 9.4.1 | Battery profiling | Run app for 24h on test device with Android Battery Historian. Measure BaroNet's actual battery consumption. Optimize if > 3%. | Battery impact < 3% over 24h |
| 9.4.2 | App startup time | Profile cold start. Target: < 2 seconds to interactive. Lazy load non-critical screens. | Cold start < 2s |
| 9.4.3 | Cloud Function latency | Profile `pressureIngest` -> `alertDispatcher` pipeline. Target: < 10 seconds from upload to push notification. | Alert latency < 10s |
| 9.4.4 | Map rendering performance | Profile hex grid overlay with 1000+ hexagons. Use `useMemo`, virtualization, level-of-detail (show fewer hexes at high zoom). Target: 60fps on mid-range device. | Map smooth at 60fps with 1000 hexagons |

---

## Phase 10 — Pilot Deployment & Iteration (Weeks 20-24)

**Goal:** Deploy to a real flood-prone location, gather data, validate the system, and iterate.

### 10.1 — Pilot Preparation
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 10.1.1 | Select pilot location | Choose flood-prone area: university campus, coastal neighborhood, or river-adjacent town. Partner with local emergency management. | Location selected, partnership established |
| 10.1.2 | Internal beta (Google Play Internal Testing) | Deploy APK via Google Play Internal Testing track. 10-20 team devices. 1 week of monitoring. | App stable over 1 week, data flowing to cloud |
| 10.1.3 | Seed the network | If area has low barometer phone density, deploy 5-10 ESP32 IoT barometer nodes (open-source design from PRD). | Minimum sensor coverage achieved |

### 10.2 — Closed Beta
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 10.2.1 | Recruit 50-100 beta testers | Campus students, local residents. Provide onboarding guide. | 50+ active devices reporting data |
| 10.2.2 | Monitor data quality | Dashboard: verify pressure readings are reasonable, aggregation is working, false positive rate. | < 5% false positive rate on Tier 2+ alerts |
| 10.2.3 | Collect user feedback | In-app feedback form (Google Forms link). Focus: battery impact perception, alert usefulness, UI clarity. | 20+ feedback responses collected |

### 10.3 — Validation & Iteration
| # | Subtask | Detail | Acceptance Criteria |
|---|---------|--------|---------------------|
| 10.3.1 | Retrospective storm analysis | When a real storm occurs during pilot, compare BaroNet's detection time vs. NWS official alert time. Target: BaroNet provides 15-30 min earlier warning. | At least 1 real storm detected with earlier warning than NWS |
| 10.3.2 | Bug fixes & iteration | Address top 5 user feedback issues. Fix any crash reports (Firebase Crashlytics). | Crash-free rate > 99% |
| 10.3.3 | Performance tuning | Adjust thresholds based on real-world data. Calibrate ML model with pilot data. Update tier scoring. | False positive rate decreases by 50% from initial |
| 10.3.4 | Public beta / Open Testing | Move to Google Play Open Testing track. Expand to broader audience. | App available on Play Store (beta) |

---

## Data Models & Schema Reference

### Firestore Collections

#### `pressure_readings` (TTL: 72 hours)
```typescript
{
  deviceId: string;          // Anonymous, rotating UUID
  h3Index: string;           // H3 Resolution 9 index
  timestamp: Timestamp;      // Server timestamp
  readings: Array<{
    p: number;               // Pressure in hPa (with differential privacy noise)
    t: number;               // Unix timestamp (ms)
  }>;
  delta: {
    d: number;               // Delta hPa (15-min window)
    dur: number;             // Duration in ms
    class: 'STABLE' | 'NOTABLE' | 'SEVERE' | 'EXTREME';
  };
  filtered: boolean;         // Was this filtered by elevation check?
  filterReason: string | null;
  receivedAt: Timestamp;
  processed: boolean;
}
```

#### `grid_aggregations`
```typescript
{
  id: string;                // "{h3Index}_{windowStartEpoch}"
  h3Index: string;
  windowStart: Timestamp;
  windowEnd: Timestamp;
  deviceCount: number;
  meanPressure: number;
  meanDelta: number;
  maxDelta: number;
  stdDev: number;
  deltaRate: number;         // hPa per minute
  neighborData: Array<{
    h3Index: string;
    meanDelta: number;
    deviceCount: number;
  }>;
}
```

#### `alerts`
```typescript
{
  alertId: string;
  h3Indices: string[];       // All affected grid cells
  tier: 'YELLOW' | 'ORANGE' | 'RED';
  score: number;             // 0-1 confidence score
  meanDelta: number;
  deviceCount: number;
  timestamp: Timestamp;
  expiresAt: Timestamp;
  weatherContext: {
    temp: number;
    humidity: number;
    rainProbability: number;
    windSpeed: number;
  };
  floodRisk: {
    score: number;
    factors: string[];
  };
  source: 'AUTOMATED' | 'DISPATCHER'; // Who triggered it
  broadcastPolygon?: GeoJSON; // If dispatcher-triggered
}
```

#### `grid_metadata` (Static, updated monthly)
```typescript
{
  h3Index: string;
  elevation: number;         // Mean elevation in meters
  drainageClass: 'EXCELLENT' | 'GOOD' | 'MODERATE' | 'POOR' | 'VERY_POOR';
  proximityToWater: number;  // Distance to nearest water body in meters
  soilType: string;
  vulnerabilityScore: number; // 0-1
  lastUpdated: Timestamp;
}
```

#### `weather_data` (TTL: 24 hours)
```typescript
{
  h3Index: string;
  timestamp: Timestamp;
  temp: number;              // Celsius
  humidity: number;          // %
  dewPoint: number;
  windSpeed: number;         // m/s
  windDirection: number;     // degrees
  rainProbability: number;   // 0-1
  conditions: string;        // 'clear', 'clouds', 'rain', etc.
  source: 'OPENWEATHER';
}
```

#### `user_reports` (TTL: 24 hours)
```typescript
{
  reportId: string;
  h3Index: string;
  type: 'FLOODED_STREET' | 'STANDING_WATER' | 'ROAD_CLOSURE' | 'POWER_OUTAGE';
  severity: 1 | 2 | 3;
  photoUrl?: string;
  timestamp: Timestamp;
  expiresAt: Timestamp;
  upvotes: number;
}
```

---

## API Contract Reference

### Mobile App -> Cloud Functions

#### `POST /ingestPressure`
**Request:**
```json
{
  "v": 1,
  "deviceId": "550e8400-e29b-41d4-a716-446655440000",
  "h3": "89283082837ffff",
  "ts": 1720000000000,
  "readings": [
    {"p": 1013.2, "t": 1720000000},
    {"p": 1013.1, "t": 1720000005}
  ],
  "delta": {"d": -3.5, "dur": 900000, "class": "SEVERE"},
  "filtered": false,
  "filterReason": null
}
```
**Response:** `200 OK` | `400 Bad Request` | `429 Rate Limited`

#### `GET /weather?h3={h3Index}`
**Response:**
```json
{
  "temp": 32.5,
  "humidity": 85,
  "dewPoint": 29.1,
  "windSpeed": 5.2,
  "conditions": "clouds",
  "rainProbability": 0.7,
  "updatedAt": 1720000000000
}
```

#### `POST /report`
**Request:**
```json
{
  "h3": "89283082837ffff",
  "type": "FLOODED_STREET",
  "severity": 2,
  "photoBase64": "..."
}
```

### Dashboard -> Cloud Functions

#### `GET /dashboard/realtime?bounds={geoBounds}`
**Response:** Array of `grid_aggregations` within bounds (SSE stream).

#### `GET /dashboard/history?start={ts}&end={ts}&bounds={geoBounds}`
**Response:** Paginated array of historical `grid_aggregations`.

#### `POST /dashboard/broadcast`
**Request:**
```json
{
  "polygon": { "type": "Polygon", "coordinates": ["..."] },
  "message": "Evacuate Zone A immediately",
  "tier": "RED",
  "expiresInMinutes": 60
}
```

---

## Risk Register

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Low adoption / cold start | High | Critical | Hybrid value (weather API fallback), IoT seed nodes, campus pilot |
| Battery drain complaints | Medium | High | Hardware batching, <3% target, transparent battery dashboard |
| False positive alerts | Medium | High | Tiered confidence, spatial correlation, ML model, configurable thresholds |
| Google Play background location policy rejection | Medium | High | Foreground service with persistent notification, clear permission rationale |
| Hermes engine incompatibility with h3-js BigInt | Low | Medium | Polyfill or use h3-js v4 (no BigInt dependency) |
| Firebase costs at scale | Low (MVP) | Medium | Firestore TTL for raw data, aggressive caching, batch writes |
| Barometer sensor calibration drift | Low | Medium | Relative deltas (not absolute values), differential privacy noise absorbs minor drift |
| Android OEM battery optimization killing service | Medium | Medium | Foreground service notification, user guide for OEM settings (Xiaomi, Samsung, etc.) |

---

## Development Timeline Summary

```mermaid
gantt
    title BaroNet Development Timeline
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d

    section Phase 0: Bootstrap
    Monorepo and CI/CD           :p0, 2025-07-07, 7d

    section Phase 1: Sensor Engine
    Native Barometer Module    :p1a, after p0, 7d
    JS Service Layer           :p1b, after p0, 7d
    Elevation Filter           :p1c, after p1b, 5d
    Foreground Service         :p1d, after p1a, 7d

    section Phase 2: Privacy and Transport
    H3 and Differential Privacy  :p2a, after p1c, 7d
    Data Upload Pipeline       :p2b, after p2a, 7d

    section Phase 3: Cloud Backend
    Ingest and Aggregation       :p3a, after p2b, 10d
    Anomaly Detection Rules    :p3b, after p3a, 5d
    Alert Dispatch             :p3c, after p3b, 5d

    section Phase 5: Citizen App UI
    Design System              :p5a, after p0, 7d
    Onboarding                 :p5b, after p5a, 5d
    Home Screen                :p5c, after p5b, 10d
    Map Screen                 :p5d, after p5c, 10d
    Reports and Settings       :p5e, after p5d, 7d

    section Phase 4: Data Fusion
    OpenWeather Integration    :p4a, after p3c, 7d
    GIS and Flood Scoring      :p4b, after p4a, 7d
    Fusion Engine              :p4c, after p4b, 7d

    section Phase 6: Alert System
    FCM Handling               :p6a, after p3c, 5d
    Tiered Alert UI            :p6b, after p6a, 7d
    Haptic Pressure Pulse      :p6c, after p6b, 5d

    section Phase 7: Pro Dashboard
    Next.js Setup              :p7a, after p3c, 5d
    Real-Time Hex Map          :p7b, after p7a, 14d
    Alert Broadcasting         :p7c, after p7b, 10d
    Historical Replay          :p7d, after p7c, 10d

    section Phase 8: ML
    Training Data              :p8a, after p4c, 10d
    Model Development          :p8b, after p8a, 14d
    Cloud ML Integration       :p8c, after p8b, 10d

    section Phase 9: Testing
    Unit and Integration Tests :p9a, after p6c, 14d
    Security Audit             :p9b, after p9a, 7d
    Performance Optimization   :p9c, after p9b, 7d

    section Phase 10: Pilot
    Internal Beta              :p10a, after p9c, 7d
    Closed Beta 50 users       :p10b, after p10a, 14d
    Validation and Public Beta :p10c, after p10b, 14d
```

---

**NOTE FOR AI AGENTS:** Always reference this plan by phase and subtask number (e.g., "Phase 1, Task 1.1.3"). The [PRD](file:///home/delta/main_app/docs/PRD.md) contains the product vision; this document contains the implementation specification. When in doubt, the acceptance criteria in this document are the source of truth for "done."
