# Comprehensive Codebase Audit vs. PRD & DEVELOPMENT_PLAN.md

This document is the result of a multi-iteration, deep-dive audit performed by specialized subagents across all major directories (`app`, `cloud`, `dashboard`, `ml`) of the BaroNet codebase. The goal of this audit was to meticulously verify the existing implementation against the architectural requirements and features explicitly defined in `PRD.md` and `DEVELOPMENT_PLAN.md`.

Below is the compilation of all critical discrepancies, architectural deviations, missing files, and implementation flaws found throughout the codebase.

---

## Part 1: Mobile Application (`app` directory)

### 1.1 Executive Summary
The codebase at `/home/delta/main_app/app` presents a surface-level implementation that severely deviates from the fundamental architectural mandates established in the PRD and `DEVELOPMENT_PLAN.md`. While the UI components and store structures exist, the core sensor engine, privacy layers, and cloud integrations have been bypassed with "easier" alternative implementations, resulting in a disconnected "gimmick" application. Multiple "Seven Deadly Sins" explicitly forbidden in the documentation have been committed.

### 1.2 Severe Architectural Deviations (The "Deadly Sins")
- **Sin #1: Bypassing Hardware Batching (Battery Drain):** Instead of utilizing the `BarometerService.ts` wrapper for the custom Kotlin native module, the application explicitly imports `Barometer` from `expo-sensors` in `SensorProvider.tsx`. It runs on a continuous 5-second JS interval rather than utilizing `maxReportLatencyUs` hardware batching. This completely breaks the battery impact constraint (< 3% daily).
- **Sin #2: No Expo Config Plugins:** The mandated Config Plugins (`withBarometer.ts`, `withForegroundService.ts`, `withHaptics.ts`, `withPermissions.ts`) do not exist. The `app/plugins` directory is missing entirely. Instead, Kotlin code was dropped directly into `android/app/src/main/java/com/baronet/`. This code will be permanently deleted upon the next `npx expo prebuild` execution.
- **Sin #5: Android 14 Foreground Service Crash Risk:** The `AndroidManifest.xml` was edited manually. It incorrectly uses `android:foregroundServiceType="location"`. It completely omits the required `FOREGROUND_SERVICE_SPECIAL_USE` permission and the `<property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" ...>` tag. The app will inevitably throw a `SecurityException` on Android 14+ devices.
- **Sin #7: Missing Graceful Barometer Absence Check:** `BarometerModule.kt` loosely checks `pressureSensor != null` instead of utilizing `PackageManager.hasSystemFeature(FEATURE_SENSOR_BAROMETER)` as strictly specified in the plan (1.1.4). In `SensorProvider.tsx`, if the barometer is absent, the app mocks fake data via `Math.random()` and uploads it as if it were real, directly contradicting the requirement to transition to a passive "Receiver mode" without fabricating readings.

### 1.3 Disconnected Pipelines & "Dead Code"
Large swaths of the critical data pipeline have been written but are never initialized or utilized anywhere in the application lifecycle. `SensorProvider.tsx` acts as a rogue orchestrator that skips the intended pipeline entirely.

- **Data Privacy & Upload Pipeline Bypass:** `SensorProvider.tsx` writes raw, unstructured data directly to a Firestore collection named `readings` (`firestore().collection('readings').add({ pressure, timestamp })`). This bypasses:
  - `PressureDeltaCalculator.ts` (Pressure deltas are never calculated; `updateDelta` in `usePressureStore` is never called).
  - `H3Converter.ts` (Data is sent without being anonymized into an H3 grid index).
  - `DifferentialPrivacy.ts` (No Laplacian noise is added to the data).
  - `DataUploader.ts` & `ApiClient.ts` (The HTTPS POST to the Cloud Function endpoint is bypassed).
- **Cloud Backend Disconnect:** Because the app writes directly to the `readings` collection, the Cloud Function `spatialAggregator.ts` (which correctly listens to `pressure_readings` for a structured payload including `deviceId`, `h3Index`, and `delta`) will **never trigger**. The cloud aggregation engine is completely disconnected from the mobile app.
- **Foreground Service Bypass:** `ForegroundServiceManager.ts` is never called. The foreground service is never properly started or managed from the JS side.
- **Alert & FCM System Bypass:** `FCMService.ts` and `AlertManager.ts` are completely disconnected. They are not initialized in `App.tsx` or anywhere else. Even though `HapticModule.kt` implements the 9-pulse pattern correctly, it will never be triggered by an incoming FCM push.
- **Battery Impact Mocking:** While `BatteryMonitor.ts` was implemented using `expo-battery` (a deviation from native `BatteryManager`), it is never called. The `useBatteryImpact.ts` hook just returns a hardcoded `{ batteryUsedPercent: 1.2 }`.

### 1.4 Missing Files & Directories
- The directories `app/plugins` and `app/native` are completely missing.
- The `app.config.js` file is missing.
- `BaroNetForegroundService.kt` and `BootReceiver.kt` are missing. The service logic was hastily shoved into an inner class inside `ForegroundServiceModule.kt` without the correct metadata for modern Android versions.

### 1.5 UI & UX Discrepancies
- **Refresh Rate Misalignment:** `HomeScreen.tsx` features a footer that reads "Data refreshes every 5 seconds." This confirms the developer prioritized a continuous real-time visual gimmick over the 5-minute hardware batching requirement detailed in the PRD, fundamentally violating the core premise of the app.

---

## Part 2: Cloud Backend (`cloud` directory)

### 2.1 Firebase Security Rules (`firestore.rules`)
- **`pressure_readings` Write Access**: The Development Plan requires client devices to upload via HTTP POST (`pressureIngest`), meaning Firestore should block direct writes (`allow write: if false;`). However, the implemented rule allows direct client creation (`allow create: if isSignedIn() ...`), bypassing the ingest pipeline.
- **`alerts` Read Access**: Implemented as `allow read: if true;`, which deviates from the plan's requirement of `allow read: if request.auth != null;`.
- **`user_reports` Write Access**: Implemented as `allow write: if isSignedIn();`, which is overly permissive. It fails to restrict updates/deletes and omits the mandatory payload validation (`request.resource.data.h3Index is string`).
- **Missing Collections**: Access rules for `grid_metadata` and `weather_data` are completely missing.
- **Undocumented Additions**: Includes rules for a `user_feedback` collection which is not defined in the plan.

### 2.2 Firestore Indexes (`firestore.indexes.json`)
- **Missing Composite Index**: Fails to define the `alerts` index (`h3Index` + `tier` + `timestamp`) explicitly mandated in Phase 0.3.5.

### 2.3 Undeployed Cloud Functions (`cloud/functions/src/index.ts`)
- The following implemented Cloud Functions are not exported in `index.ts` and will therefore fail to deploy to Firebase:
  - `polygonBroadcast` (Phase 7.3.3)
  - `getRealtimeAggregations` (Phase 7.2.4)
  - `getHistoricalReplays` (Phase 7.4.2)

### 2.4 Incomplete Implementations & Mocks (`cloud/functions/src/`)
- **`aggregation/spatialAggregator.ts`**:
  - **Neighbor Fetching Missing**: Fails to fetch ring-1 neighbor grids (`h3.gridDisk(h3Index, 1)`). The H3 logic is commented out and `neighborData` is passed as an empty array.
  - **Math Stubs**: Standard deviation calculations are left as unresolved stubs (`// Update stdDev logic...`).
- **`aggregation/anomalyDetector.ts`**:
  - **Broken Multi-Grid Logic**: Due to the missing neighbor data in the aggregator, this function hardcodes its input as `detectAnomalies(data, [data])` instead of pulling actual adjacent grid data. Consequently, the multi-grid anomaly detection will silently fail in production.
- **`fusion/gisService.ts`**:
  - **Static Mock Data**: Completely bypasses actual GIS API integration (Mapbox Terrain / OSM). Values for `fetchElevation`, `fetchDrainageClass`, and `fetchProximityToWater` are hardcoded to `15`, `'POOR'`, and `50`.
- **`ml/modelInference.ts`**:
  - **Hardcoded Feature Inputs**: Static variables (`elevation = 15.0; temp = 22.0`, etc.) are used for feature tensors instead of dynamically querying `grid_metadata` and `weather_data`.
- **`ml/trainingDataExporter.ts`**:
  - **Missing Feature Columns**: The CSV export completely omits all weather and GIS variables (`temp`, `humidity`, `elevation`, etc.) required by Phase 8.2.1, exporting only pressure-related data.
- **`dashboard/realtimeApi.ts`**:
  - **Missing Debounce Logic**: Sets up an SSE stream but omits the required debouncing constraint ("Debounce 1 update/s max") mandated in Phase 7.2.4.

### 2.5 Architectural & Tech Stack Deviations
- **ML Tech Stack**: `package.json` relies on `onnxruntime-node` instead of the TensorFlow pipeline (`Python/TF` or TFLite) described in Phase 8.
- **Rate Limiting Engine**: `ingest/pressureIngest.ts` manages rate limiting via a local in-memory JavaScript `Map`. This is ineffective in a multi-instance serverless environment and risks memory leaks.

---

## Part 3: Web Dashboard (`dashboard` directory)

### 3.1 Architectural Deviations
* **Backend Functions Placed in Next.js:** The Phase 2 repository structure and Phase 7 requirements explicitly mandate that `polygonBroadcast.ts`, `historicalApi.ts`, and `realtimeApi.ts` reside in the Firebase backend (`cloud/functions/src/dashboard/`). The developer completely ignored this and implemented them as Next.js API Routes (`src/app/api/broadcast/route.ts`, `src/app/api/history/route.ts`, `src/app/api/realtime/route.ts`).
* **Real-time Debouncing Ignored:** Phase 7.2.4 requires the real-time API to debounce updates to `1 update/s max`. The current SSE implementation forwards `onSnapshot` data immediately with zero debouncing logic.
* **Component Naming & Structure:** Phase 7.3.1 specifies `PolygonDrawTool.tsx` as the wrapper for Mapbox GL Draw. The developer created this file as a 7-line useless placeholder and implemented the actual drawing logic in an undocumented file named `DrawControl.tsx`.

### 3.2 Missing Features & Incomplete Files
* **Non-Existent UI Layers (Phase 7.2.2 & 7.2.3):** `PressureHeatmap.tsx` and `FloodRiskOverlay.tsx` are literally 7-line empty `<div>` components. The "Pressure" and "Flood Risk" toggle buttons in `app/dashboard/page.tsx` are pure HTML facades with no `onClick` handlers or state linkage.
* **Incomplete Alert Broadcast Panel (Phase 7.3.2):** The panel requires a "Form: message, tier, expiry." The implementation in `AlertBroadcastPanel.tsx` only contains a text area for the message. The `tier` and `expiresInMinutes` are hardcoded to `'CRITICAL'` and `60` in the fetch request.
* **Incomplete Time Slider (Phase 7.4.1):** The plan mandates a "Date/time picker + play/pause/speed" control. `TimeSlider.tsx` completely lacks a date/time picker (it simply mocks the last 24 hours on mount) and has no playback speed toggles.
* **Stubbed Sub-Routes:** The files `app/dashboard/replay/page.tsx` and `app/dashboard/broadcast/page.tsx` contain nothing but a header and a static paragraph. They are dead ends.

### 3.3 Security & Authentication Failures
* **Missing Auth Implementation (Phase 7.1.4):** The requirement dictates "Email/password for verified emergency managers. Roles: viewer, dispatcher, admin."
  * The `/login` page is entirely missing. 
  * There is no Firebase Client Auth SDK initialization in the app.
  * The `middleware.ts` blindly checks if a cookie named `session` exists without any cryptographic validation, Firebase JWT parsing, or role-based access control (RBAC).
* **Hardcoded Dispatcher UID:** Because there is no auth system, `src/app/api/broadcast/route.ts` dangerously hardcodes the auth context: `const authUid = 'dispatcher-123';`.
* **Missing Admin Auth Function:** The `adminAuth.ts` file listed in the backend repository structure is entirely absent.

### 3.4 Dependency & UI Discrepancies
* **Typography Violation (Phase 5.1.2):** The plan strictly instructs to use `@fontsource/inter` and `@fontsource/jetbrains-mono` (NOT Google Fonts). Neither of these exist in `package.json`, and the app defaults to basic sans-serif.
* **Extraneous Dependencies:** `maplibre-gl` is installed alongside `mapbox-gl`. The plan only authorizes `mapbox-gl` / `react-map-gl`. `lucide-react` is also installed without specification. 

---

## Part 4: Machine Learning (`ml` directory)

### 4.1 Architectural Deviations
- **Scikit-Learn Instead of TensorFlow:** Section 1 of the DEV PLAN and the PRD explicitly mandate the ML stack: `TensorFlow Lite (on-device) + Python/TF on Cloud Functions`. The models are implemented entirely using `scikit-learn` (`IsolationForest` and `RandomForestClassifier` in `src/model.py`). Although `tensorflow>=2.8.0` is listed in `requirements.txt`, it is never imported or used.
- **Flawed Edge Model Export (TFLite Workaround):** Because the models were written in `scikit-learn`, `export_tflite.py` is forced to use `skl2onnx` and `onnxtflite` to convert the model to TFLite. Furthermore, it only exports the `RandomForestClassifier` component to ONNX/TFLite, completely dropping the `IsolationForest` (unsupervised) component. The edge model is fundamentally incomplete compared to the cloud ensemble model.
- **Missing Vertex AI Pipeline:** Subtask 8.3.3 mandates a model retraining pipeline using Vertex AI. There are no Dockerfiles, configuration scripts, or pipeline files related to Vertex AI anywhere. The training pipeline consists solely of local python scripts.

### 4.2 Missing Files & Unimplemented Features
- **Missing OpenWeather Historical Backfill:** Subtask 8.1.2 mandates backfilling weather data using both NOAA Storm Events *and* OpenWeather historical data. There is no script, logic, or provision for backfilling OpenWeather historical data.
- **Missing `elevator_noise` Data Label:** Subtask 8.1.1 mandates that exported training data must have specific labels: `storm`, `no_storm`, and `elevator_noise`. The mock data generation in `src/data_pipeline.py` only generates a binary `is_anomaly` column (0 or 1), completely omitting the critical `elevator_noise` label required to solve PRD Challenge 1. In `src/feature_engineering.py`, the fallback logic maps `storm` to `1` and treats everything else as `0`, meaning `elevator_noise` would be incorrectly classified as normal data.
- **Failure to Simulate Spatial Correlation:** The PRD heavily emphasizes "multi-device spatial correlation" to filter out single-device anomalies. In `src/data_pipeline.py`, the mock dataset hardcodes exactly *one* H3 index (`'89283082837ffff'`) for all 10,000 samples. It completely fails to simulate adjacent cells or actual spatial correlation. Features like `neighborMeanDelta` are mathematically meaningless in the training data.

### 4.3 Implementation Mismatches
- **Incorrect Target Collection for NOAA Backfill:** Subtask 8.1.2 states "Backfill `weather_data`". The `src/backfill_noaa.py` script writes the data directly to a `historical_storms` collection instead.
- **H3 Python API Version Mismatch Risk:** `requirements.txt` specifies `h3>=3.7.3`. In `src/backfill_noaa.py`, the code uses `h3.latlng_to_cell`, which is exclusively an H3 v4.x API. If `pip` resolves the version to `3.7.3`, the script will crash. The requirement should explicitly enforce `h3>=4.0.0` to match the JS version.
- **Notebook Mismatches:** The jupyter notebooks in `ml/notebooks/` rely on the flawed `data_pipeline.py` script. For example, `01_data_exploration.ipynb` generates data that lacks the multi-class labels (`elevator_noise`) defined in the DEV PLAN.

---
**END OF AUDIT REPORT**
