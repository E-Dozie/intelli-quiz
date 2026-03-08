import globals from "globals";
import pluginJs from "@eslint/js";
import pluginReactConfig from "eslint-plugin-react/configs/recommended.js";
import { fixupConfigRules } from "@eslint/compat";
import pluginReactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default [
  {
    files: ["**/*.{js,mjs,cjs,ts,jsx,tsx}"],
    ignores: ["dist/**"], // Ignore the dist directory
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
        ecmaVersion: "latest",
        sourceType: "module",
      },
      globals: {
        ...globals.browser,
        ...globals.node,
        __REACT_DEVTOOLS_GLOBAL_HOOK__: "readonly", // Add this global
        chrome: "readonly", // Add this global if needed for browser extensions
        browser: "readonly", // Add this global if needed for browser extensions
        gapi: "readonly", // Add this global if needed for Google APIs
      },
    },
    plugins: {
      "react-hooks": pluginReactHooks,
    },
    rules: {
      ...pluginJs.configs.recommended.rules,
      ...pluginReactConfig.rules,
      ...pluginReactHooks.configs.recommended.rules,
      "react/react-in-jsx-scope": "off",
      "react/jsx-uses-react": "off",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn", // Change to warn for now
      "react/no-unescaped-entities": "warn", // Change to warn for now
      "no-fallthrough": "error", // Keep as error
      "no-empty": "warn", // Change to warn
      "no-cond-assign": "warn", // Change to warn
      "no-prototype-builtins": "warn", // Change to warn
      "getter-return": "warn", // Change to warn
      "no-misleading-character-class": "warn", // Change to warn
      "valid-typeof": "warn", // Change to warn
      "no-async-promise-executor": "warn", // Change to warn
      "no-self-assign": "warn", // Change to warn
      "no-control-regex": "warn", // Change to warn
      "no-useless-escape": "warn", // Change to warn
    },
    settings: {
      react: {
        version: "detect",
      },
    },
  },
  ...tseslint.configs.recommended,
  ...fixupConfigRules(pluginReactConfig),
];