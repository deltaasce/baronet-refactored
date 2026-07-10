/**
 * withBarometer — Expo Config Plugin
 *
 * Ensures that BarometerModule.kt, BarometerPackage.kt survive `npx expo prebuild`.
 * Copies the native Kotlin source files into the android project during prebuild.
 *
 * In the current setup (non-CNG), these files already exist in android/.
 * This plugin is a safeguard for continuous native generation (CNG) workflows.
 */
const { withDangerousMod, withMainApplication } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const BAROMETER_MODULE_SOURCE = `package com.baronet

import android.content.Context
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule

class BarometerModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), SensorEventListener {

    private val sensorManager: SensorManager =
        reactContext.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    private val pressureSensor: Sensor? = sensorManager.getDefaultSensor(Sensor.TYPE_PRESSURE)

    override fun getName() = "BarometerModule"

    @ReactMethod
    fun isAvailable(promise: Promise) {
        val hasBarometer = reactApplicationContext.packageManager
            .hasSystemFeature(PackageManager.FEATURE_SENSOR_BAROMETER)
        promise.resolve(hasBarometer)
    }

    @ReactMethod
    fun startListening(batchIntervalMs: Int, promise: Promise) {
        if (pressureSensor == null) {
            promise.reject("NO_SENSOR", "Barometer sensor not available")
            return
        }
        val maxReportLatencyUs = batchIntervalMs * 1000
        sensorManager.registerListener(
            this,
            pressureSensor,
            SensorManager.SENSOR_DELAY_NORMAL,
            maxReportLatencyUs
        )
        promise.resolve(true)
    }

    @ReactMethod
    fun stopListening(promise: Promise) {
        sensorManager.unregisterListener(this)
        promise.resolve(true)
    }

    override fun onSensorChanged(event: SensorEvent?) {
        event?.let {
            val params = Arguments.createMap().apply {
                putDouble("pressure", it.values[0].toDouble())
                putDouble("timestamp", System.currentTimeMillis().toDouble())
            }
            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("onBarometerData", params)
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
}`;

const BAROMETER_PACKAGE_SOURCE = `package com.baronet

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class BarometerPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        return listOf(BarometerModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return emptyList()
    }
}`;

function withBarometer(config) {
    config = withDangerousMod(config, [
        'android',
        async (cfg) => {
            const projectRoot = cfg.modRequest.projectRoot;
            const targetDir = path.join(
                projectRoot,
                'android',
                'app',
                'src',
                'main',
                'java',
                'com',
                'baronet'
            );

            // Ensure directory exists
            fs.mkdirSync(targetDir, { recursive: true });

            const moduleFile = path.join(targetDir, 'BarometerModule.kt');
            // Only write if file doesn't exist (don't overwrite manual edits)
            if (!fs.existsSync(moduleFile)) {
                fs.writeFileSync(moduleFile, BAROMETER_MODULE_SOURCE, 'utf-8');
            }

            const packageFile = path.join(targetDir, 'BarometerPackage.kt');
            if (!fs.existsSync(packageFile)) {
                fs.writeFileSync(packageFile, BAROMETER_PACKAGE_SOURCE, 'utf-8');
            }

            return cfg;
        },
    ]);

    config = withMainApplication(config, (cfg) => {
        const contents = cfg.modResults.contents;
        const search = 'return PackageList(this).packages';
        if (contents.includes(search)) {
            const replacement =
                'val packages = PackageList(this).packages\n' +
                '            packages.add(BarometerPackage())\n' +
                '            return packages';
            cfg.modResults.contents = contents.replace(search, replacement);
        }
        return cfg;
    });

    return config;
}

module.exports = { withBarometer };
