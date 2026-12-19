import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  // DSP (Meyda, the Web Audio graph) lives in src/hooks and reaches the scene and the
  // panel only as AudioFeatures props. Hooks never import rendering code.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/hooks/**'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{
          name: 'meyda',
          message: 'DSP lives in src/hooks/useAudioAnalyzer.ts; components read AudioFeatures from props.',
        }],
      }],
      'no-restricted-syntax': ['error',
        {
          selector: 'NewExpression[callee.name=/^(Audio|webkitAudio|OfflineAudio)Context$/]',
          message: 'The Web Audio graph is built in src/hooks/useAudioAnalyzer.ts, not in components.',
        },
        {
          selector: 'MemberExpression[property.name=/^(Audio|webkitAudio|OfflineAudio)Context$/]',
          message: 'The Web Audio graph is built in src/hooks/useAudioAnalyzer.ts, not in components.',
        },
      ],
    },
  },
  {
    files: ['src/hooks/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['three', 'three/*', '@react-three/*', '**/components/*'],
          message: 'Hooks produce the feature stream and rendering consumes it; keep rendering imports out of src/hooks.',
        }],
      }],
    },
  },
  {
    files: ['tests/**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
  },
])
