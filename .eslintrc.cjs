module.exports = {
  root: true,
  env: { browser: true, es2020: true, node: true, webextensions: true },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', 'dist-extension', '.eslintrc.cjs'],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: {
      jsx: true,
    },
  },
  plugins: ['react-refresh'],
  settings: {
    react: {
      version: 'detect',
    },
  },
  rules: {
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],
    'react/prop-types': 'off', // We'll use TypeScript for prop validation later
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  },
  globals: {
    chrome: 'readonly',
  },
}