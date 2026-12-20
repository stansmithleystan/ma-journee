const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// La version web (web/) a ses propres dépendances : Metro l'ignore.
const webDir = path.resolve(__dirname, 'web').replace(/[/\\^$.*+?()[\]{}|]/g, '\\$&');
config.resolver.blockList = [new RegExp('^' + webDir + '/.*')];

module.exports = config;
