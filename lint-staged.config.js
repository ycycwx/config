export default {
    '**/*.{js,jsx,cjs,mjs,mts,cts,ts,tsx}': ['oxlint --fix --deny-warnings', 'oxfmt --no-error-on-unmatched-pattern'],
    '**/*.{json,md,yml,yaml}': 'oxfmt --no-error-on-unmatched-pattern',
};
