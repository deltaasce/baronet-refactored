/**
 * withPermissions — Expo Config Plugin
 *
 * Adds all required Android permissions for BaroNet to the AndroidManifest.xml:
 * - Location (fine, coarse, background)
 * - Internet
 * - Vibrate
 * - Foreground service + special use
 * - Wake lock
 * - Boot completed
 * - Post notifications (Android 13+)
 */
const { withAndroidManifest } = require('expo/config-plugins');

const REQUIRED_PERMISSIONS = [
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_BACKGROUND_LOCATION',
    'android.permission.INTERNET',
    'android.permission.VIBRATE',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.POST_NOTIFICATIONS',
];

function withPermissions(config) {
    return withAndroidManifest(config, (cfg) => {
        const manifest = cfg.modResults.manifest;

        if (!manifest['uses-permission']) {
            manifest['uses-permission'] = [];
        }

        const permissions = manifest['uses-permission'];

        for (const perm of REQUIRED_PERMISSIONS) {
            const exists = permissions.some(
                (p) => p.$?.['android:name'] === perm
            );
            if (!exists) {
                permissions.push({ $: { 'android:name': perm } });
            }
        }

        return cfg;
    });
}

module.exports = { withPermissions };
