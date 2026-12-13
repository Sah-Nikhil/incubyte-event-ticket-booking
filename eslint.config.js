import ts from 'typescript-eslint'

export default [
  {
    ignores: [
      '**/build/**',
      '**/.react-router/**',
      '**/coverage/**',
      '**/dist/**',
    ],
  },
  ...ts.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-debugger': 'error',
      'no-constant-condition': 'error',
    },
  },
]
