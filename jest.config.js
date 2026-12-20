module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/web/'],
  setupFiles: ['./jest.setup.js'],
};
