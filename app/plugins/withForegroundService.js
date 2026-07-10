/**
 * withForegroundService — Expo Config Plugin
 *
 * Configures AndroidManifest.xml for the BaroNet foreground service:
 * - Adds FOREGROUND_SERVICE and FOREGROUND_SERVICE_SPECIAL_USE permissions
 * - Registers BaroNetForegroundService with foregroundServiceType="specialUse"
 * - Adds the PROPERTY_SPECIAL_USE_FGS_SUBTYPE property (required for Android 14+)
 * - Registers BootReceiver for BOOT_COMPLETED
 *
 * This prevents the SecurityException on Android 14+ devices (Sin #5).
 */
const { withAndroidManifest } = require('expo/config-plugins');

function withForegroundService(config) {
    return withAndroidManifest(config, (cfg) => {
        const manifest = cfg.modResults.manifest;

        // Ensure permissions array exists
        if (!manifest['uses-permission']) {
            manifest['uses-permission'] = [];
        }

        const permissions = manifest['uses-permission'];
        const requiredPerms = [
            'android.permission.FOREGROUND_SERVICE',
            'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
            'android.permission.RECEIVE_BOOT_COMPLETED',
        ];

        for (const perm of requiredPerms) {
            const exists = permissions.some(
                (p) => p.$?.['android:name'] === perm
            );
            if (!exists) {
                permissions.push({ $: { 'android:name': perm } });
            }
        }

        // Find the <application> element
        const application = manifest.application?.[0];
        if (!application) return cfg;

        if (!application.service) {
            application.service = [];
        }

        // Add BaroNetForegroundService if not present
        const serviceExists = application.service.some(
            (s) => s.$?.['android:name'] === '.BaroNetForegroundService'
        );
        if (!serviceExists) {
            application.service.push({
                $: {
                    'android:name': '.BaroNetForegroundService',
                    'android:foregroundServiceType': 'specialUse',
                    'android:exported': 'false',
                },
                property: [
                    {
                        $: {
                            'android:name': 'android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE',
                            'android:value': 'barometer_monitoring',
                        },
                    },
                ],
            });
        }

        // Add BootReceiver if not present
        if (!application.receiver) {
            application.receiver = [];
        }
        const receiverExists = application.receiver.some(
            (r) => r.$?.['android:name'] === '.BootReceiver'
        );
        if (!receiverExists) {
            application.receiver.push({
                $: {
                    'android:name': '.BootReceiver',
                    'android:exported': 'false',
                    'android:enabled': 'true',
                },
                'intent-filter': [
                    {
                        action: [
                            {
                                $: {
                                    'android:name': 'android.intent.action.BOOT_COMPLETED',
                                },
                            },
                        ],
                    },
                ],
            });
        }

        return cfg;
    });
}

module.exports = { withForegroundService };
