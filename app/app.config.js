/**
 * app.config.js — Expo Config that wraps app.json and applies custom Config Plugins.
 *
 * These plugins ensure that native Kotlin modules and AndroidManifest entries
 * survive `npx expo prebuild` — addressing Sin #2 from the audit.
 */
const { withBarometer } = require('./plugins/withBarometer');
const { withForegroundService } = require('./plugins/withForegroundService');
const { withHaptics } = require('./plugins/withHaptics');
const { withPermissions } = require('./plugins/withPermissions');

module.exports = ({ config }) => {
  // Start from the existing app.json config
  let cfg = {
    ...config,
    plugins: [
      // Keep existing plugins from app.json
      ...(config.plugins || []),
    ],
  };

  // Apply our custom config plugins in order
  cfg = withPermissions(cfg);
  cfg = withForegroundService(cfg);
  cfg = withBarometer(cfg);
  cfg = withHaptics(cfg);

  return cfg;
};
