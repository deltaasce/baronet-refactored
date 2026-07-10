/**
 * withHaptics — Expo Config Plugin
 *
 * Ensures that HapticModule.kt survives `npx expo prebuild`.
 * The HapticModule implements the signature 9-pulse "Pressure Pulse" haptic pattern
 * used for RED tier alerts.
 */
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const HAPTIC_MODULE_SOURCE = `package com.baronet

import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.content.Context
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise

class HapticModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "HapticModule"

    @ReactMethod
    fun pressurePulse(promise: Promise) {
        try {
            val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val manager = reactApplicationContext.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                manager.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                reactApplicationContext.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                // 9-pulse signature pattern: 3 heavy pulses (200ms on, 100ms off) x 3 repetitions
                val timings = longArrayOf(0, 200, 100, 200, 100, 200, 500, 200, 100, 200, 100, 200, 500, 200, 100, 200, 100, 200)
                val amplitudes = intArrayOf(0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255)
                val effect = VibrationEffect.createWaveform(timings, amplitudes, -1)
                vibrator.vibrate(effect)
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(longArrayOf(0, 200, 100, 200, 100, 200, 500, 200, 100, 200, 100, 200, 500, 200, 100, 200, 100, 200), -1)
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("HAPTIC_ERROR", e.message)
        }
    }
}`;

function withHaptics(config) {
    return withDangerousMod(config, [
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

            fs.mkdirSync(targetDir, { recursive: true });

            const targetFile = path.join(targetDir, 'HapticModule.kt');
            if (!fs.existsSync(targetFile)) {
                fs.writeFileSync(targetFile, HAPTIC_MODULE_SOURCE, 'utf-8');
            }

            return cfg;
        },
    ]);
}

module.exports = { withHaptics };
