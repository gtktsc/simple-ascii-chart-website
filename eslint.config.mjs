import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

// Same base as the other *.gtktsc.com Next sites: core web vitals (React,
// hooks, a11y, import, @next/next) plus the TypeScript rules.
const config = [
  {
    ignores: [".next/**", "node_modules/**", "app/generated/**", "coverage/**"],
  },
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          ignoreRestSiblings: true,
          varsIgnorePattern: "^_",
        },
      ],
    },
  },
];

export default config;
