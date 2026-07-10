# BaroNet Codebase Alignment Report — PRD vs DEVELOPMENT_PLAN vs Actual Implementation

**Generated:** 2026-07-10
**Scope:** `/home/delta/main_app/` (app, cloud, dashboard, ml)
**Baseline Documents:** `docs/PRD.md`, `docs/DEVELOPMENT_PLAN.md`, `AUDIT.md`

> **Note:** The existing `AUDIT.md` was written prior to significant fixes across the codebase. This report supersedes it with current findings.

---

## Executive Summary

The BaroNet codebase is in a **mixed state of alignment**. Since the prior `AUDIT.md` was written, roughly **15-20 critical issues have been fixed** across all 4 areas (plugins now exist, Android 14+ compliance added, SensorProvider pipelines corrected, ML migrated to TensorFlow, etc.). However, **25+ significant issues remain**, including several that render key features non-functional.

| Area | Previously Reported Issues | Fixed Since Audit | Remaining Issues |
|------|---------------------------|-------------------|------------------|
| Mobile App (`app/`) | ~18 | ~10 | ~30 (2 critical) |
| Cloud Backend (`cloud/`) | ~10 | ~10 | ~22 (2 critical) |
| Dashboard (`dashboard/`) | ~12 | ~10 | ~15 (1 high) |
| ML (`ml/`) | ~8 | ~7 | ~19 (7 high) |

**Top 3 Critical Blockers:**
1. **GIS Service throws errors on all real lookups** — `cloud/functions/src/fusion/gisService.ts` stubs throw `"Not Implemented"`, crashing the flood-risk scoring pipeline
2. **Admin auth always returns true** — `cloud/functions/src/dashboard/adminAuth.ts:1-4` is a stub with zero verification
3. **Onboarding completely skipped** — `app/src/app/navigation/RootNavigator.tsx:12` hardcodes `hasCompletedOnboarding = true`

---

## 1. Mobile App (`app/`) — Alignment Report

### 1.1 Things That NOW Align (Fixed Since Prior Audit)

| Requirement | Current State |
|---|---|
| Expo Config Plugins exist | 4 plugins present in `plugins/` (`withBarometer.js`, `withForegroundService.js`, `withHaptics.js`, `withPermissions.js`) |
| `app.config.js` applies all plugins | Correctly configured |
| Android 14+ FGS compliance | `FOREGROUND_SERVICE_SPECIAL_USE` permission + `foregroundServiceType="specialUse"` declared |
| Hardware batching implemented | `BarometerModule.kt:48-55` uses `samplingPeriodUs=5000000` and `maxReportLatencyUs` |
| Pipeline using correct chain | `SensorProvider` → `BarometerService` → `DataUploader` (ElevationFilter → PressureDeltaCalculator → DifferentialPrivacy → DataAnonymizer → ApiClient) |
| Direct Firestore writes STOPPED | App now POSTs to Cloud Function endpoint, not directly to Firestore |
| Haptic 9-pulse pattern | `HapticModule.kt` implements correct 3×3 heavy pulse pattern |
| `h3-js` v4.x | `^4.1.0` in package.json, Hermes-compatible |
| Graceful barometer absence | Uses `PackageManager.hasSystemFeature(FEATURE_SENSOR_BAROMETER)` |
| Foreground service started | `SensorProvider.tsx:140` calls `ForegroundServiceManager.start()` |
| FCMService + AlertManager initialized | Called from `App.tsx:37-39` |
| UI banner says "5 minutes" | Updated from erroneous "5 seconds" |

### 1.2 Missing Config Plugin Source-Tree Directory

| Issue | Location | Detail |
|---|---|---|
| **No `native/` directory** | Expected: `app/native/` | The DEVELOPMENT_PLAN mandates a `native/` source-of-truth directory for Kotlin files. Instead, Kotlin is embedded as JS template strings inside the plugin `.js` files. This breaks the "source of truth" model and makes maintenance harder. |

### 1.3 Critical Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| **C1** | **Onboarding always skipped** | `app/src/app/navigation/RootNavigator.tsx:12` | `hasCompletedOnboarding = true` is hardcoded. Users never see onboarding, permissions are never requested, barometer detection never happens. **This breaks the entire permission flow.** |
| **C2** | **Font dependencies missing** | `app/package.json` | PRD §5.1.2 mandates `@fontsource/inter` and `@fontsource/jetbrains-mono`. Neither is installed. `typography.ts` references `fontFamily: 'Inter'` but it falls back to system fonts. |

### 1.4 High-Severity Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| **H1** | `usePressureStore.updateDelta()` never called | `app/src/store/usePressureStore.ts` | `PressureDeltaCalculator.calculate()` is called in `DataUploader.ts:19` but the result is never written to the store. `currentDelta` is always null. |
| **H2** | `useLocation.ts` returns hardcoded mock | `app/src/hooks/useLocation.ts` | Returns `{ h3Index: "89283082837ffff", altitude: 120 }` — a single static value. No real `LocationService` integration. |
| **H3** | `deviceCapabilities.ts` returns hardcoded `true` | `app/src/utils/deviceCapabilities.ts` | Always says barometer is available. Never calls the native module. |
| **H4** | `ApiClient.ts` has placeholder URL | `app/src/services/network/ApiClient.ts:4` | `baseURL: 'https://<YOUR_CLOUD_REGION>-<YOUR_PROJECT>.cloudfunctions.net'` — placeholders not configured. All uploads silently fail or hit wrong endpoint. |
| **H5** | `AlertDetailScreen` uses mock components | `app/src/screens/AlertDetailScreen.tsx` | `StormMap` and `HexGridOverlay` are inline placeholder components, not real implementations. |
| **H6** | `ReportScreen` API call commented out | `app/src/screens/ReportScreen.tsx:51-58` | User flood reports are never actually submitted. |
| **H7** | `AuthProvider` sets hardcoded user | `app/src/app/providers/AuthProvider.tsx` | `{ uid: 'anon_12345', isAnonymous: true }` — no real Firebase Auth integration. |
| **H8** | Plugin `withHaptics.js` has WRONG pattern | `app/plugins/withHaptics.js` (embedded string) | Embedded Kotlin has 8 pulses `[0, 100, 80, 100, ...]` instead of required 9 pulses. The compiled `HapticModule.kt` on disk has the CORRECT 9-pulse pattern — they are out of sync. |
| **H9** | `RootNavigator.tsx` hardcoded `hasCompletedOnboarding = true` (duplicate of C1) | See C1 | |
| **H10** | Lite mode description contradicts PRD | `app/src/screens/SettingsScreen.tsx:55-73` | Lite mode description says "reduced sensor polling" (60s), but PRD defines Lite mode as "Receiver mode" (no data collection, only alert reception). |
| **H11** | `permissionUtils.ts` always returns `true` | `app/src/utils/permissionUtils.ts` | Logs but never actually requests permissions. Combined with C1 (onboarding skipped), permissions are never requested from the user. |
| **H12** | `PressureDeltaCalculator.ts` uses synchronous `require()` for RemoteConfig | `app/src/services/barometer/PressureDeltaCalculator.ts:46` | `require('../config/RemoteConfigService')` inside function body instead of top-level import. |

### 1.5 Medium-Severity Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| M1 | `expo-sensors` still in `package.json` | Line 31 | Not used for barometer anymore, but lingering dependency |
| M2 | `OnboardingScreen.tsx` has `expo-sensors` fallback | Line 81 | `require('expo-sensors')` for non-Android platforms — backdoor |
| M3 | `AndroidManifest.xml` missing `<uses-feature barometer required="false">` | — | Required by DEVELOPMENT_PLAN §0.2.5 |
| M4 | BootReceiver lacks SharedPreferences check | `BootReceiver.kt` | Always restarts FGS on boot unconditionally |
| M5 | `useAlerts.ts` returns hardcoded `[]` | `app/src/hooks/useAlerts.ts` | Never reads from `useAlertStore` |
| M6 | `AlertManager.ts` calls `handleTier3` but `PressurePulseOverlay` missing "View Details" | `PressurePulseOverlay.tsx` | Only has "Dismiss Alarm" — the "View Details" navigation is missing |

---

## 2. Cloud Backend (`cloud/`) — Alignment Report

### 2.1 Things That NOW Align (Fixed Since Prior Audit)

| Requirement | Current State |
|---|---|
| Firestore rules block direct client write on `pressure_readings` | `allow write: if false` ✓ |
| Firestore rules require auth for `alerts` | `allow read: if isSignedIn()` ✓ |
| Firestore rules validate `h3Index` on `user_reports` | Addressed ✓ |
| `grid_metadata` and `weather_data` rules exist | Now present ✓ |
| Composite index for `alerts` (h3Index + tier + timestamp) | Now defined ✓ |
| `polygonBroadcast` exported in `index.ts` | Now exported ✓ |
| `getRealtimeAggregations` exported | Now exported ✓ |
| `getHistoricalReplays` exported | Now exported ✓ |
| Neighbor grid fetching (ring-1) in spatialAggregator | Uses `h3.gridDisk` correctly ✓ |
| stdDev calculation (Welford's algorithm) | Implemented ✓ |
| Multi-grid anomaly detection with real neighbor data | Uses dynamic Firestore fetch ✓ |
| Rate limiting in pressureIngest (Firestore-based) | Replaced in-memory Map ✓ |
| Training data exporter includes weather/GIS columns | Now included ✓ |
| SSE debounce in realtimeApi | Partial implementation ✓ |

### 2.2 Critical Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| **C3** | **GIS service throws "Not Implemented" on all real lookups** | `cloud/functions/src/fusion/gisService.ts` | `fetchElevation()`, `fetchDrainageClass()`, `fetchProximityToWater()` all throw `new Error("Not Implemented")`. The entire flood-risk scoring and data-fusion pipeline crashes for any uncached grid. |
| **C4** | **Admin auth is a stub — always returns true** | `cloud/functions/src/dashboard/adminAuth.ts:1-4` | `verifyDispatcherAuth = (idToken: string): boolean => { return true; }`. No JWT verification. Any token authorizes all admin operations. |

### 2.3 High-Severity Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| **H13** | Weather doc lookup in `modelInference.ts` always misses | `modelInference.ts:35` | Looks up by `${h3Index}` but docs are keyed as `${h3Index}_${timestamp}`. Always falls back to hardcoded defaults. |
| **H14** | Same bug in `trainingDataExporter.ts` | `trainingDataExporter.ts:36` | Same doc ID mismatch corrupts training data with default weather values. |
| **H15** | Model path invalid in deployed functions | `modelInference.ts:9` | `MODEL_PATH = path.join(__dirname, '../../../ml/models/rf_model.onnx')`. The `ml/` directory is not deployed with Cloud Functions — model won't exist at runtime. |
| **H16** | Hardcoded IoT API key fallback | `cloud/functions/src/utils/authHelpers.ts:2` | `process.env.IOT_API_KEY || 'hardcoded-beta-key-replace-in-prod'` — secret shipped in source code. |
| **H17** | Missing `weather_data` composite index | `firestore.indexes.json` | `getCachedWeather` queries `(h3Index, timestamp)` — needs composite index. Will fail on production data volume. |
| **H18** | `onnxruntime-node` instead of TensorFlow | `cloud/functions/package.json` | PLAN specifies TensorFlow/Python stack. Using onnxruntime-node is a significant deviation. |
| **H19** | No Vertex AI/automated retraining pipeline | Entire `cloud/` | Phase 8.3.3 automated retraining pipeline completely absent. |

### 2.4 Medium-Severity Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| M7 | `grid_metadata` requires auth instead of public read | `firestore.rules` | PLAN says `allow read: if true;` — actual is `if isSignedIn()` |
| M8 | `user_reports` is publicly readable | `firestore.rules` | PLAN says `if request.auth != null` — actual is `if true` |
| M9 | `thresholdEngine.ts` only includes primary grid, not neighbors | `thresholdEngine.ts:46` | `h3Indices: [h3Index]` — should include neighbor cells |
| M10 | No Firestore TTL policy configuration | `firebase.json` | PLAN says TTL field policy. Using scheduled deletion as workaround. |
| M11 | `dataFusionEngine.ts` unrealistic weather defaults | `dataFusionEngine.ts` | Falls back to benign conditions (temp=20, humidity=50) when weather cache empty |
| M12 | `historicalApi.ts` missing pagination and bounds | `historicalApi.ts` | No cursor/offset, no geo bounds filtering |
| M13 | Duplicate `polygonBroadcast.ts` dead code | `cloud/functions/src/alerts/polygonBroadcast.ts` | Compiled but never registered as Cloud Function |
| M14 | SSE no keepalive heartbeat | `realtimeApi.ts` | Proxies may close idle connections |

---

## 3. Dashboard (`dashboard/`) — Alignment Report

### 3.1 Things That NOW Align (Fixed Since Prior Audit)

| Requirement | Current State |
|---|---|
| Login page exists | `src/app/login/page.tsx` ✓ |
| Firebase Client Auth SDK initialized | `src/services/firebaseClient.ts` ✓ |
| Hardcoded authUid removed from API routes | API routes no longer exist — calls Firebase Functions endpoint ✓ |
| `PressureHeatmap.tsx` not an empty div | Contains working `getPressureHeatmapLayer()` function ✓ |
| `FloodRiskOverlay.tsx` not an empty div | Contains working `getFloodRiskLayer()` function ✓ |
| `PolygonDrawTool.tsx` has working logic | Contains `DrawControl` component with `MapboxDraw` + `polygonToCells` ✓ |
| `AlertBroadcastPanel.tsx` has tier/expiry form | Tier dropdown and expiry number input present ✓ |
| `TimeSlider.tsx` has date picker + speed selector | `datetime-local` inputs, 1x/2x/5x/10x speed, play/pause ✓ |
| Toggle buttons have `onClick` handlers | Both Pressure and Flood Risk toggles functional ✓ |
| `@fontsource/inter` and `@fontsource/jetbrains-mono` in `package.json` | Listed as dependencies ✓ |
| `maplibre-gl` NOT installed | Confirmed absent ✓ |
| `lucide-react` NOT installed | Confirmed absent ✓ |

### 3.2 High-Severity Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| **H20** | **Middleware JWT verification is broken** | `dashboard/src/middleware.ts:4-17` | `decodeJwt()` only base64-decodes the payload without cryptographic signature verification. Any forged cookie payload is trusted. |
| **H21** | **Missing `@deck.gl/aggregation-layers` dependency** | `dashboard/package.json` | `PressureHeatmap.tsx` imports `HeatmapLayer` from this package but it's not listed as a dependency. Build will fail at runtime. |
| **H22** | **Font packages not actually installed** | `dashboard/node_modules/` | `@fontsource/inter` and `@fontsource/jetbrains-mono` in `package.json` but NOT in `node_modules`. `layout.tsx` imports them — will fail on build. |
| **H23** | **Next.js config suppresses all errors** | `dashboard/next.config.mjs` | `ignoreDuringBuilds: true` and `ignoreBuildErrors: true`. Broken imports (like H21) pass CI undetected. |
| **H24** | **decks.gl version mismatch** | `dashboard/package.json` | Core/react at `^9.3.6` but geo-layers at `^8.9.35`. Incompatible API surface. |

### 3.3 Medium-Severity Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| M15 | `HexMap.tsx` has hardcoded dummy Mapbox token | Line 25 | Falls back to `'pk.eyJ1IjoiZHVtbXki...'` if env var not set |
| M16 | SSE URL depends on env var — no fallback | `HexMap.tsx:37` | If `NEXT_PUBLIC_FIREBASE_FUNCTIONS_URL` not set, SSE silently fails |
| M17 | `HexMap.tsx` SSE handler has no debouncing | Line 39 | Every SSE event triggers immediate React re-render — missing 1 update/s max debounce |
| M18 | `replay/page.tsx` and `broadcast/page.tsx` are stubs | Both | Re-export `<DashboardHome />` instead of dedicated views |
| M19 | No Heatmap toggle button in sidebar | `dashboard/page.tsx` | Code supports `activeLayer === 'heatmap'` but no UI button for it |
| M20 | `session` cookie has 5-day max age | `login/page.tsx` | Overly long session without refresh token rotation |

---

## 4. ML (`ml/`) — Alignment Report

### 4.1 Things That NOW Align (Fixed Since Prior Audit)

| Requirement | Current State |
|---|---|
| TensorFlow/Keras model (replaced sklearn) | `model.py` now uses TensorFlow Keras autoencoder + classifier ✓ |
| TFLite export (replaced skl2onnx workaround) | `export_tflite.py` uses `tf.lite.TFLiteConverter.from_keras_model()` ✓ |
| Multiple H3 indices in mock data | `data_pipeline.py:29` uses `h3.grid_disk` with random neighbor selection ✓ |
| 3-class labels (incl. elevator_noise) | `data_pipeline.py:24` generates 3 classes: 0=normal, 1=storm, 2=elevator_noise ✓ |
| `backfill_noaa.py` writes to `weather_data` collection | Correct collection ✓ |
| `h3>=4.0.0` in requirements.txt | Correct version ✓ |
| Vertex AI directory exists | `vertex_ai/` has Dockerfile, cloudbuild.yaml, pipeline.py ✓ |

### 4.2 High-Severity Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| **H25** | **OpenWeather historical backfill is mocked, not real** | `ml/src/backfill_noaa.py:13-23` | Returns `np.random.normal()` values instead of calling real API. Phase 8.1.2 requirement not met. |
| **H26** | **NOAA data is 3 hardcoded mock entries** | `ml/src/backfill_noaa.py:25-68` | When `noaa_storm_events.csv` missing (it always is — `data/` empty), generates 3 hardcoded mock storms. |
| **H27** | **No training labels generated from historical storms** | `ml/src/backfill_noaa.py:49-51` | Stores weather data but never generates labeled training data. Phase 8.1.2 "Label grids with actual storms" is unimplemented. |
| **H28** | **Vertex AI pipeline ops are stubs** | `ml/vertex_ai/pipeline.py:8-29` | `fetch_data_op` just prints a path and returns it. `deploy_model_op` is `pass`. No actual data fetching or deployment. |
| **H29** | **Notebook crashes — references non-existent `is_anomaly` column** | `ml/notebooks/01_data_exploration.ipynb` | Cell 2 references `df['is_anomaly']` but data produces `label` column. Will raise `KeyError`. |
| **H30** | **Model trained on purely synthetic data** | `ml/src/train.py` | `data/` and `models/` directories are empty. Every training run starts from scratch with random mock data. |
| **H31** | **Keras model deviates from specified sklearn ensemble** | `ml/src/model.py` | PLAN specifies `IsolationForest + RandomForestClassifier` ensemble. Current code uses single Keras multi-task model. |

### 4.3 Medium-Severity Issues

| # | Issue | Location | Detail |
|---|---|---|---|
| M21 | No separate cloud serialized model artifact | `export_tflite.py` | Only produces TFLite — no SavedModel for `modelInference.ts` |
| M22 | No model versioning/provenance | `ml/models/` | No version tags, metadata, or training run tracking |
| M23 | `data_pipeline.py` has dead v3 fallback code | Lines 29-31 | `h3.k_ring` fallback is unreachable since `h3>=4.0.0` is required |
| M24 | `scikit-learn` not in `requirements.txt` | `requirements.txt` | Used by `train.py` and `feature_engineering.py` via TensorFlow transitive dep only |
| M25 | `feature_engineering.py` dead code for `is_anomaly` | Line 26-27 | Would silently produce binary labels instead of 3-class if triggered |
| M26 | `02_feature_engineering.ipynb` calls legacy method | Notebook | Uses `engineer_features(df, is_training=True)` documented as legacy — data leakage risk |
| M27 | `03_model_training.ipynb` no hyperparameter tuning | Notebook | No cross-validation, no checkpointing |

---

## 5. Cross-Cutting Issues (Systemic)

| # | Issue | Areas Affected | Detail |
|---|---|---|---|
| X1 | No real Firebase project connected | app, cloud, dashboard | `google-services.json` present but `ApiClient.ts` has placeholder URL. Cloud functions may not be deployed. |
| X2 | Dashboard depends on Cloud Functions that may not deploy | dashboard, cloud | Points to `NEXT_PUBLIC_FIREBASE_FUNCTIONS_URL` but cloud exports may have configuration issues. |
| X3 | Multiple secret/API key placeholders | All areas | Mapbox token, OpenWeather API key, Firebase config, IoT API key — all either placeholder values or missing environment variables. |

---

## 6. Summary of All Deviations by Priority

### Critical (System-Breaking) — 3 Issues

| Ref | Issue | Area |
|-----|-------|------|
| C3 | GIS service throws on all real lookups — flood-risk pipeline dead | cloud |
| C4 | Admin auth stub — all operations authorized | cloud |
| C1 | Onboarding always skipped — permissions never requested | app |

### High — 18 Issues

| Ref | Issue | Area |
|-----|-------|------|
| H1 | `usePressureStore.updateDelta()` never called | app |
| H2 | `useLocation.ts` returns hardcoded mock | app |
| H3 | `deviceCapabilities.ts` returns hardcoded `true` | app |
| H4 | `ApiClient.ts` has placeholder URL — uploads fail | app |
| H5 | `AlertDetailScreen` uses mock components | app |
| H6 | `ReportScreen` API call commented out | app |
| H7 | `AuthProvider` hardcoded user — no real auth | app |
| H8 | Plugin `withHaptics.js` has wrong 8-pulse pattern | app |
| H10 | Lite mode contradicts PRD definition | app |
| H11 | `permissionUtils.ts` always returns `true` | app |
| H12 | Synchronous `require()` for RemoteConfig | app |
| H13 | Weather doc lookup misses in modelInference | cloud |
| H14 | Same weather doc bug in trainingDataExporter | cloud |
| H15 | Model path invalid in deployed functions | cloud |
| H16 | Hardcoded IoT API key in source | cloud |
| H17 | Missing `weather_data` composite index | cloud |
| H18 | onnxruntime-node vs mandated TensorFlow | cloud |
| H19 | No Vertex AI automated retraining | cloud |
| H20 | Dashboard middleware JWT not verified | dashboard |
| H21 | Missing `@deck.gl/aggregation-layers` dep | dashboard |
| H22 | Font packages missing from node_modules | dashboard |
| H23 | Next.js config suppresses all build errors | dashboard |
| H24 | deck.gl version mismatch | dashboard |
| H25 | OpenWeather backfill is mocked (random) | ml |
| H26 | NOAA data is 3 hardcoded mock entries | ml |
| H27 | No training labels from historical storms | ml |
| H28 | Vertex AI pipeline ops are stubs | ml |
| H29 | Notebook references non-existent column | ml |
| H30 | Model trained on purely synthetic data | ml |
| H31 | Keras model deviates from specified sklearn ensemble | ml |

### Medium — 20 Issues (See sections M1-M27 in report above)

---

## 7. What the Prior AUDIT.md Got Wrong

| Prior AUDIT Claim | Actual Status |
|---|---|
| `plugins/` directory missing | **EXISTS** — 4 plugin files present |
| `app.config.js` missing | **EXISTS** — correctly configured |
| `BaroNetForegroundService.kt` missing | **EXISTS** in android source tree |
| `BootReceiver.kt` missing | **EXISTS** in android source tree |
| `SensorProvider` writes directly to Firestore | **CORRECTED** — uses DataUploader → ApiClient pipeline |
| `useBatteryImpact.ts` returns hardcoded 1.2% | **CORRECTED** — calls `BatteryMonitor.calculateImpact()` |
| `AndroidManifest.xml` uses `foregroundServiceType="location"` | **CORRECTED** — uses `"specialUse"` |
| Login page missing (dashboard) | **EXISTS** at `src/app/login/page.tsx` |
| Firebase Client Auth SDK not initialized | **EXISTS** — `firebaseClient.ts` |
| Hardcoded authUid in broadcast route | **REMOVED** — no API routes exist |
| `PressureHeatmap.tsx` empty placeholder | **CORRECTED** — contains working layer function |
| `FloodRiskOverlay.tsx` empty placeholder | **CORRECTED** — contains working layer function |
| `PolygonDrawTool.tsx` useless placeholder | **CORRECTED** — contains working DrawControl |
| `AlertBroadcastPanel` missing tier/expiry | **CORRECTED** — both form fields present |
| `TimeSlider` missing date picker/speed | **CORRECTED** — both implemented |
| Toggle buttons have no onClick handlers | **INCORRECT CLAIM** — both have working handlers |
| sklearn (IsolationForest + RandomForest) | **CORRECTED** — now uses TensorFlow Keras |
| skl2onnx/onnxtflite export workaround | **CORRECTED** — uses TFLiteConverter |
| Single H3 index for all mock data | **CORRECTED** — uses `grid_disk` with random selection |
| Missing `elevator_noise` label | **CORRECTED** — 3 classes generated |
| Writes to `historical_storms` collection | **CORRECTED** — writes to `weather_data` |
| `h3>=3.7.3` version mismatch | **CORRECTED** — now `h3>=4.0.0` |

---

## 8. Conclusion

The codebase has significantly improved since the original `AUDIT.md` was written, with roughly half the reported issues now fixed. However, **the remaining issues are serious enough that the application cannot function as a real product**. Key problems:

1. **The data pipeline has placeholder URLs** — no actual Firebase project is connected, so no data flows end-to-end
2. **The flood-risk scoring (BaroNet's "killer feature") is dead code** — GIS service throws errors and weather doc lookups always miss
3. **Security is completely bypassed** — admin auth is a stub, onboarding is always skipped, permissions never requested
4. **The ML pipeline trains on synthetic data only** — no real historical weather data is ever fetched
5. **The dashboard has build-blocking dependency gaps** suppressed by error-ignoring config

**To make this a real (not "gimmick") application, the following must happen:**
1. Connect to a real Firebase project and deploy all Cloud Functions
2. Fix the GIS service to use real API lookups
3. Fix the weather document ID pattern across model inference and training export
4. Implement real Firebase Auth integration in the app and dashboard
5. Fix the middleware to use Firebase Admin SDK for JWT verification
6. Implement real OpenWeather/NOAA backfill
7. Install missing npm dependencies and fix version mismatches
