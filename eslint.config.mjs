import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['node_modules', 'test-results', 'playwright-report', 'blob-report'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // page objects expose expect*() helpers; count them as assertions
      'playwright/expect-expect': [
        'error',
        {
          assertFunctionNames: [
            'expectLoaded',
            'expectError',
            'expectToast',
            'expectUrl',
            'loginExpectingSuccess',
            'expectBadCredentials',
          ],
        },
      ],
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-skipped-test': 'warn',
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  prettier,
);
