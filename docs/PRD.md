 🌪️ BARONET: The Hyperlocal Atmospheric & Flood Early Warning Network

> **"The Waze for Extreme Weather. Code Against Climate Collapse."**
>
> 🚨 **AI AGENT PREAMBLE:** This PRD defines the product vision. Every technical decision MUST be validated against the companion `DEVELOPMENT_PLAN.md`. Do NOT deviate from the specified architecture (H3 grids, Firebase, Expo bare + Config Plugins, Kotlin native modules). Do NOT "simplify" by removing the native sensor layer — that IS the product. If a feature seems hard to implement, it is intentional; ask the human operator for guidance rather than substituting a web-only mockup.

---

## I. EXECUTIVE SUMMARY

Climate change is increasing the frequency and severity of hyperlocal, sudden-impact weather events like flash floods, microbursts, and derechos. Traditional weather forecasting relies on sparse, macro-level weather stations (usually at airports) and is excellent at predicting tomorrow's weather, but fatally flawed at predicting what will happen on your specific street in the next 30 minutes.

**BaroNet** solves this by transforming millions of everyday Android smartphones into a dense, hyperlocal atmospheric sensor network. By mirroring the privacy-first, crowdsourced architecture of Google's Android Earthquake Alerts System (AEAS), BaroNet uses onboard barometric pressure sensors to detect the invisible precursors of extreme weather, delivering life-saving **"nowcasts"** (0–90 minute warnings) with neighborhood-level precision.

> **What BaroNet is NOT:**
> - ❌ A generic weather app that displays OpenWeatherMap data
> - ❌ A static dashboard with placeholder charts
> - ❌ A React-only web app without native mobile capabilities
> - ❌ A demo/mockup without a real backend
>
> **What BaroNet IS:**
> - ✅ A real native Android app with a Kotlin Foreground Service
> - ✅ A real-time Firebase backend ingesting real pressure data
> - ✅ A privacy-preserving H3 hex-grid aggregation system
> - ✅ A life-saving haptic alert system ("Pressure Pulse")
> - ✅ A professional Deck.gl-powered command center for emergency managers

---

## II. THE PROBLEM & SDG ALIGNMENT

### The "Between the Stations" Blind Spot

Standard weather apps (Apple Weather, AccuWeather) rely on macro-data. If a violent microburst forms between two official weather stations, radar often misses it until the rain is already falling. Furthermore, standard apps do not account for micro-topography — they don't know that your specific street is at the bottom of a hill with poor drainage, making it a flash-flood death trap while the next neighborhood over remains dry.

### 🎯 SDG Alignment

| SDG | Contribution |
|-----|--------------|
| **SDG 13 (Climate Action)** | Building community resilience against climate-driven extreme weather |
| **SDG 11 (Sustainable Cities)** | Mapping urban heat islands and flood vulnerabilities for better city planning |
| **SDG 6 (Clean Water & Sanitation)** | Protecting municipal water infrastructure from sudden flood contamination |
| **SDG 3 (Good Health & Well-Being)** | Preventing weather-related injuries and fatalities |
| **SDG 2 (Zero Hunger)** | Providing micro-climate data to rural agricultural communities to protect crops from sudden frost or hail |

---

## III. TARGET STAKEHOLDERS & VALUE PROPOSITION

| Stakeholder | Value Proposition |
|-------------|-------------------|
| **Everyday Citizens** | Hyperlocal, life-saving alerts to evacuate low-lying areas or avoid flooded commutes before water rises |
| **Emergency Management (FEMA, Local 911)** | Real-time "God-view" of atmospheric pressure gradients to deploy first responders proactively |
| **Urban Planners & City Engineers** | Identify exact blocks where pressure and water pool, guiding infrastructure investments |
| **Agricultural Cooperatives** | Micro-climate alerts to cover sensitive crops or adjust irrigation before sudden freeze/storm |

---

## IV. CORE ARCHITECTURE: The "Google Earthquake" Parallel

> 🚨 **AI AGENT NOTE:** This table is NOT a metaphor. It is a literal 1:1 architectural blueprint. Every row must be implemented as described. Do NOT collapse rows into "a generic notification system."

| Google Earthquake Alerts System (AEAS) | BaroNet Atmospheric Network |
|----------------------------------------|------------------------------|
| Sensor: Accelerometer (detects P-waves) | Sensor: **Barometer** (detects pressure drops) |
| Trigger: On-device motion threshold | Trigger: On-device **ΔPressure threshold** |
| Network: Centralized Cloud (No Mesh) | Network: **Centralized Cloud (No Mesh)** |
| Privacy: Anonymous grid aggregation | Privacy: **Anonymous H3 Hex-grid aggregation** |
| Filter: Multi-device spatial correlation | Filter: **Multi-device spatial correlation** |
| Output: ShakeAlert Push Notification | Output: **"Pressure Pulse" Haptic Alert** |

### The Technical Pipeline

```
┌──────────────────────────────────────────────────────────────┐
│ EDGE (The Phone)                                              │
│  Foreground Service (Kotlin) + Hardware Sensor Batching       │
│  Samples barometer every 5 seconds, wakes CPU every 5 minutes │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│ FILTER (The Phone)                                            │
│  Calculate ΔPressure. If drop > 3 hPa/15min AND               │
│  GPS altitude is stable → package data. Otherwise discard.    │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│ TRANSPORT                                                     │
│  HTTPS POST. NO raw GPS transmitted.                          │
│  lat/lng → H3 Hex Grid Index (Resolution 9, ~0.1 km²)         │
│  Only the Grid ID is sent. Differential privacy noise added.  │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│ CLOUD (The Brain)                                             │
│  Firebase Cloud Functions ingest millions of pings.           │
│  ML anomaly detection looks for spatial correlation:          │
│  "Are 500 phones in Grid Cells A, B, C all reporting          │
│   pressure drops simultaneously?"                             │
└──────────────────────────────────────────────────────────────┘
                            ↓
┌──────────────────────────────────────────────────────────────┐
│ ACTION                                                        │
│  If confirmed → FCM push to devices ONLY in affected H3 grids │
│  Tier 3 events trigger the "Pressure Pulse" haptic alarm      │
└──────────────────────────────────────────────────────────────┘
```

---

## V. DATA STRATEGY: The "Secret Sauce" (Data Fusion)

> **Judges will ask:** "If you use public APIs for temp/humidity, why not just use the standard weather app?"
>
> **Your answer:** BaroNet does not replace standard weather stations; it supercharges them through a 3-Layer Data Fusion model. Standard apps are **Macro-Forecasting** (days out). BaroNet is **Micro-Nowcasting** (minutes out).

### Layer 1: The Context (Public APIs — OpenWeather/NOAA)
- **What it provides:** Ambient Temperature, Humidity, Macro Radar
- **Why we use it:** Phones don't have ambient temp/humidity sensors. APIs tell us the air mass is unstable (e.g., 90°F + 95% humidity = high storm potential).

### Layer 2: The Trigger (Crowdsourced Barometers)
- **What it provides:** Real-time, block-by-block barometric pressure drops
- **Why it's superior:** The API updates every hour. The phones update every 5 seconds. We catch the exact moment the storm initiates, providing a 30-90 minute lead time before the rain hits.

### Layer 3: The Vulnerability (Static GIS / OpenStreetMap)
- **What it provides:** Digital Elevation Models (DEM), soil saturation data, drainage capacity
- **Why it's superior:** The API says "heavy rain." BaroNet + GIS says "heavy rain + low elevation + poor drainage on 4th Street = Imminent Flash Flood on 4th Street."

---

## VI. FEATURE SET & USER EXPERIENCE (UX)

### 📱 1. The Citizen App (Everyday User)

#### The "Pressure Pulse" Haptic Alert
When a severe anomaly is detected, the phone delivers a unique, heavy haptic vibration pattern (3 heavy pulses × 3 repetitions = 9 total pulses). Users learn to recognize this as "the weather is about to turn violent," even before looking at the screen.

> 🚨 **Implementation note:** This MUST be a native Kotlin module using `VibrationEffect.createWaveform()`. Web/JS vibration APIs cannot produce the required intensity or pattern.

#### Hyperlocal Home Screen
- Current local pressure trend (last 60 min graph)
- API-derived temp/humidity
- "Neighborhood Storm Map" showing pressure gradients moving across local streets

#### Contribution & Battery Dashboard
- Gamifies participation ("You've contributed 1,247 readings to protect your city!")
- Clearly displays battery usage (target: **<2% daily**) to build trust

#### BaroNet Lite Mode
For users with budget phones lacking barometers, or in rural areas with low network density. They receive macro-alerts and can manually report flooded streets (Waze-style) to help the network.

> 🚨 **CRITICAL UX PRINCIPLE:** The app must NEVER display an error or "your phone is not supported" message when a barometer is absent. The onboarding flow detects the missing sensor and gracefully transitions the user to "BaroNet Lite" mode with a positive message: "Your phone can still receive life-saving alerts. Welcome to BaroNet Lite."

### 🖥️ 2. The Professional Dashboard (Emergency Managers)

#### Atmospheric Heat Map
Real-time visualization of pressure gradients across a county. Watch the "pressure valley" of a storm moving in real-time. Built with **Deck.gl `H3HexagonLayer`** over **Mapbox GL JS**.

#### Flood Risk Overlay
Fuses live BaroNet pressure drops with city drainage maps to highlight streets in red that are at immediate risk of pooling.

#### Targeted Alert Broadcasting
Allows 911 dispatchers to draw a polygon on the map and send a customized push notification only to the phones inside that polygon (e.g., "Evacuate Zone A immediately").

#### Historical Replay
Allows urban planners to replay past storm data to see exactly which neighborhoods experienced the most severe pressure drops, guiding future infrastructure budgets.

---

## VII. ENGINEERING CHALLENGES & MITIGATIONS

> 🚨 **AI AGENT NOTE:** This section proves we are real engineers who understand production realities. Every mitigation must be implemented as specified. Do NOT skip these.

### Challenge 1: "Elevator False Positives" (Sensor Noise)

**The Issue:** A user steps into an elevator and goes to the 10th floor. The barometer registers a massive pressure drop, which looks exactly like a severe storm.

**The Mitigation:** Multi-Sensor Fusion.
- The app checks GPS/accelerometer. If the phone is moving vertically at elevator speeds, or driving up a hill, the data is tagged as "Elevation Change" and filtered out by the cloud ML.
- Furthermore, a storm affects thousands of phones; an elevator affects one. The spatial correlation filter instantly discards single-device anomalies.

### Challenge 2: Battery Drain & Background Execution

**The Issue:** Continuous sensor polling will kill the battery, and Android OS will kill the background app.

**The Mitigation:**
- We use Android's **Foreground Service** with a persistent notification (legally required for continuous background tracking).
- We utilize **Hardware Sensor Batching** via `maxReportLatencyUs = 300_000_000` (5 min), allowing the sensor chip to store readings and wake the main CPU only once every 5 minutes to upload the batch.
- Battery impact is kept strictly under **3%**.

### Challenge 3: Alert Fatigue

**The Issue:** If the app sends 5 false "storm incoming" alerts, users will disable notifications and miss the real emergency.

**The Mitigation:** Tiered Confidence Scoring.

| Tier | Confidence | User Experience |
|------|------------|-----------------|
| **Tier 1 (Yellow)** | 0.3-0.6 | "Monitoring pressure drop." (No push, only in-app map update) |
| **Tier 2 (Orange)** | 0.6-0.85 | "Storm likely in 1 hour." (Standard push notification with sound) |
| **Tier 3 (Red)** | 0.85-1.0 | "IMMEDIATE FLOOD RISK." (Pressure Pulse haptic, full-screen override, requires >95% ML confidence with multi-device correlation) |

### Challenge 4: The Cold Start Problem & Hardware Fragmentation

**The Issue:** The app is useless if there are only 5 users in a city. Also, 30% of budget Android phones lack barometers.

**The Mitigation:**

1. **Hardware Check:** The app uses `PackageManager.hasSystemFeature(FEATURE_SENSOR_BAROMETER)` on launch to sort users into "Contributors" and "Receivers" — **with NO error state for either**.

2. **Hybrid Value:** Even with zero local users, the app pulls public API data to provide standard forecasts, ensuring immediate utility.

3. **IoT Nodes:** For rural/agricultural cold starts, we provide an open-source blueprint for a $10 ESP32 Wi-Fi barometer node that schools/farmers can build to seed the network.

### Challenge 5: Expo Prebuild Wipes Native Code

**The Issue:** Modern Expo uses Continuous Native Generation (CNG). Any `.kt` file dropped directly into `android/` is deleted on the next `npx expo prebuild`.

**The Mitigation:** **All native Kotlin files are injected via Expo Config Plugins** (located in `app/plugins/`). These plugins use `withDangerousMod`, `withAndroidManifest`, and `withMainApplication` to copy files and register packages at prebuild time. This ensures native code survives the CNG cycle.

### Challenge 6: Android 14+ Foreground Service Restrictions

**The Issue:** Android 14 introduced strict rules for Foreground Services. Declaring only `FOREGROUND_SERVICE` causes an immediate `SecurityException` crash.

**The Mitigation:**
- Declare `FOREGROUND_SERVICE_SPECIAL_USE` in the manifest
- Set `android:foregroundServiceType="specialUse"` in the `<service>` tag
- Provide `<property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="atmospheric_pressure_monitoring_for_public_safety"/>`

### Challenge 7: Hermes BigInt Incompatibility

**The Issue:** `h3-js` v3.x uses `BigInt`, which crashes React Native's Hermes engine.

**The Mitigation:** Use **`h3-js@^4.0.0`** which removes `BigInt` dependency. This is a HARD requirement — do not downgrade.

---

## VIII. PRIVACY, SECURITY, & ETHICS

To achieve mass adoption, BaroNet must be inherently privacy-preserving, matching Google's strict standards.

### No Raw Location Tracking
The app **never** uploads raw Latitude/Longitude. It uses the **H3 spatial indexing library on-device** to convert coordinates into a hexagonal Grid ID. The cloud only knows "Device X is in Hexagon Y."

### Differential Privacy
Before uploading pressure data, the app adds microscopic, randomized **Laplacian noise** to the reading. This prevents bad actors from reverse-engineering a user's exact altitude (and thus, their specific apartment floor or house).

### Ephemeral Data
Raw, individual device pings are **deleted from the server after 72 hours** (Firestore TTL field policy). Only the aggregated, anonymized climate models are kept long-term.

### Strict Opt-In
Users must explicitly grant "Allow All the Time" location and sensor permissions, with a clear, jargon-free explanation of why it is needed to save lives.

---

## IX. LONG-TERM IMPACT & FUTURE ROADMAP

### Phase 1: MVP & Validation (Months 1-3)
- Android app with Foreground Service, Barometer batching, H3 Grid conversion
- Firebase backend with basic spatial aggregation
- Pilot deployment in a single, flood-prone university campus or neighborhood

### Phase 2: ML & Data Fusion (Months 4-6)
- Integration of OpenWeather API and OpenStreetMap elevation data
- Train the anomaly detection ML model using historical storm data
- Launch the "Pressure Pulse" haptic alert system

### Phase 3: Institutional Scale (Months 7-12)
- Build the Professional Dashboard for local Emergency Management agencies
- Partner with municipal governments to integrate BaroNet alerts into city-wide 911 dispatch systems
- Expand to agricultural sectors for micro-climate crop protection

### The Ultimate Vision
BaroNet shifts society from **reactive disaster response** to **proactive disaster avoidance**. By utilizing the supercomputer in every citizen's pocket, we can build an invisible, global shield against the increasingly volatile weather patterns caused by climate collapse, ensuring that when the sky turns dark, no community is caught off guard.

---

## X. WHAT SUCCESS LOOKS LIKE (Acceptance Criteria for a "Working" BaroNet)

> 🚨 **AI AGENT: THIS IS THE MOST IMPORTANT SECTION.** Before submitting your work, verify ALL of the following. If any item is false, the app is NOT complete — it is a generic placeholder.

### The "Is It Actually Working?" Checklist

- [ ] **Physical Device Test:** The app is installed on a real Android phone with a barometer (Pixel, Samsung Galaxy S-series). NOT an emulator.
- [ ] **Logcat Verification:** `adb logcat | grep BaroNet` shows real pressure readings (≈ 1013 hPa ± 10) being sampled.
- [ ] **Foreground Service:** A persistent notification reading "BaroNet is monitoring atmospheric pressure" is visible in the notification shade and cannot be swiped away.
- [ ] **Hardware Batching:** The CPU is NOT waking every 5 seconds. `adb shell dumpsys sensorservice` confirms batched delivery every 5 minutes.
- [ ] **Firebase Connection:** The Firebase Console → Firestore → `pressure_readings` collection shows real documents being written by the app.
- [ ] **H3 Grid Integrity:** Documents in Firestore contain valid H3 indices (e.g., `89283082837ffff`), NEVER raw lat/lng.
- [ ] **Multi-Device Correlation:** Running the app on 5+ physical devices in the same location, then simulating a pressure drop (e.g., placing all phones in a sealed container with a vacuum pump, OR using a test harness that sends coordinated fake drops via the ingest endpoint) produces a real alert document in the `alerts` collection.
- [ ] **FCM Delivery:** The alert triggers an actual push notification on devices subscribed to the affected H3 topic.
- [ ] **Haptic Pattern:** The "Pressure Pulse" fires a distinct 9-pulse vibration pattern on Tier 3 alerts — noticeably different from a standard notification buzz.
- [ ] **Dashboard Live Data:** The Next.js dashboard at `localhost:3000` renders Deck.gl hexagons that update within 5 seconds of new Firestore data.
- [ ] **Polygon Broadcast:** Drawing a polygon on the dashboard and clicking "Send Alert" actually delivers FCM messages to test devices in the selected H3 cells.
- [ ] **Privacy Audit:** Running a Firestore scan script finds ZERO documents containing raw lat/lng coordinates or stable device IDs.
- [ ] **Battery Impact:** After 24 hours of continuous monitoring, Android Battery Historian shows BaroNet consuming < 3% of total battery.
- [ ] **No-Barometer Graceful Degradation:** Installing the app on a phone WITHOUT a barometer (e.g., budget Redmi) results in a smooth transition to "BaroNet Lite" mode — no errors, no crashes, no "your phone is not supported" screens.
- [ ] **Expo Prebuild Survival:** Running `npx expo prebuild --clean` and then `npx expo run:android` results in a working app with all Kotlin native modules intact and registered.

### The "Gimmick" Red Flags (If ANY of these are true, the app is a fake)

🚩 The "barometer" data is hardcoded or randomly generated
🚩 The dashboard uses static JSON files instead of live Firestore queries
🚩 The "alert system" only displays mock banners with no real FCM backend
🚩 There is no Kotlin code, only JavaScript wrappers around npm packages
🚩 The app only works on iOS or web (BaroNet is Android-first because iOS does not expose background barometer access)
🚩 The "H3 hex grid" is just a visual overlay with no real spatial indexing
🚩 Firebase is mocked or uses the local emulator only, with no real deployed Cloud Functions
🚩 The "Pressure Pulse" haptic is just a standard `Vibration.vibrate(500)` call

---

## XI. REQUIRED REFERENCES

- **Companion Technical Document:** `DEVELOPMENT_PLAN.md` (the implementation bible)
- **API Contracts:** `docs/API_CONTRACTS.md`
- **Data Models:** `docs/DATA_MODELS.md`
- **Architecture Diagrams:** `docs/ARCHITECTURE_DIAGRAMS.md`

---

> **FINAL NOTE FOR AI AGENTS:** If you are reading this PRD and about to generate code, pause. Ask yourself: "Am I about to build a generic weather app that displays OpenWeather data, OR am I about to build a native Android sensor network with a real Firebase backend?" If it's the former, re-read this document from the top. BaroNet's entire value proposition lives in the **native sensor layer**, the **H3 privacy-preserving aggregation**, and the **real-time spatial correlation engine**. If you skip any of these, you are not building BaroNet — you are building a weather app that happens to be named BaroNet.
