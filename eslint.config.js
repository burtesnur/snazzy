import js from "@eslint/js";
import globals from "globals";

export default [
  {
    files: ["**/*.js"],
    ignores: ["node_modules/**", "bot.db"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.node
      }
    },
    rules: {
      ...js.configs.recommended.rules,

      // Practical Node.js rules
      "no-unused-vars": ["warn", { "argsIgnorePattern": "^_" }],
      "no-console": "off", // bots legitimately log
      "no-process-exit": "off",

      // Code clarity
      "eqeqeq": ["error", "always"],
      "curly": ["error", "all"],
    },
  },
];

