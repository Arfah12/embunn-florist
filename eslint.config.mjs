// Local flat ESLint boundary so this Next.js app never inherits parent folder configs
export default [
  {
    ignores: [".next/**", "node_modules/**", "out/**"],
  },
];
