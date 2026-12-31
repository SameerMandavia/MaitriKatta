import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/** Without this, a component that is only used in JSX counts as unused. */
const jsxUses = {
  rules: {
    'mark-used': {
      create: (context) => ({
        JSXOpeningElement({ name }) {
          let first = name;
          while (first.type === 'JSXMemberExpression') first = first.object;
          if (first.type === 'JSXIdentifier') context.sourceCode.markVariableAsUsed(first.name, first);
        },
      }),
    },
  },
};

export default [
  { ignores: ['dist'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { 'react-hooks': reactHooks, jsx: jsxUses },
    rules: {
      'jsx/mark-used': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
    },
  },
  { files: ['*.js'], languageOptions: { globals: globals.node } },
  { files: ['public/admin-sw.js'], languageOptions: { globals: globals.serviceworker } },
];
