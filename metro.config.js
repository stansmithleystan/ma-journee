const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const webDir = path.resolve(__dirname, 'web').replace(/[/\\^$.*+?()[\]{}|]/g, '\\$&');
const config = {
  // La version web (web/) a ses propres dépendances : Metro l'ignore.
  resolver: { blockList: [new RegExp('^' + webDir + '/.*')] },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
