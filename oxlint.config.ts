import {configure} from './oxlint/index.js';

export default configure(
    {
        node: true,
        typescript: true,
    },
    {
        ignorePatterns: ['eslint/**', 'oxfmt/**', 'oxlint/**'],
        overrides: [
            {
                files: ['src/eslint/base.ts'],
                rules: {
                    'max-lines': 'off',
                },
            },
        ],
    }
);
