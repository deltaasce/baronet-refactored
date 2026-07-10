package com.baronet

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
}