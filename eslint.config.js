// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'web/*'],
  },
  {
    // Les apostrophes dans <Text> ne posent pas de problème en React Native.
    rules: { 'react/no-unescaped-entities': 'off' },
  },
]);
