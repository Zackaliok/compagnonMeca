const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// expo-sqlite's web target loads a wa-sqlite WASM binary; without this,
// Metro tries (and fails) to parse it as JS source.
config.resolver.assetExts.push('wasm');

module.exports = withNativeWind(config, { input: './global.css' });
