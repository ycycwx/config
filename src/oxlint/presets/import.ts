import {defaultExceptions} from '../options.js';
import type {OxlintConfig} from 'oxlint';
import type {Rules} from '../options.js';

export interface ImportConfigOptions {
    /**
     * Rule changes for the import preset. These rules apply to all files, like the second argument of `configure`, and
     * also override the preset's `.cjs`/`.cts` exception for CommonJS syntax.
     */
    rules?: Rules;
}

// Compiled to CommonJS, so `require()` and `module.exports` are the module syntax rather than a leak.
const COMMONJS_EXCEPTIONS = {
    'import/no-commonjs': 'off',
} satisfies Rules;

export function createImportConfig({rules}: ImportConfigOptions = {}): OxlintConfig {
    const commonjs = defaultExceptions(COMMONJS_EXCEPTIONS, rules);
    return {
        plugins: ['import'],
        rules: {
            // Aligned with src/eslint/base.ts (import/order is handled by @yotsubacy/config/oxfmt).
            // Not yet supported natively in Oxlint: import/no-deprecated, import/no-extraneous-dependencies,
            // import/no-unresolved.
            'import/consistent-type-specifier-style': ['error', 'prefer-top-level'],
            'import/default': 'error',
            'import/export': 'error',
            'import/exports-last': 'off',
            'import/extensions': 'off',
            'import/first': 'error',
            'import/group-exports': 'off',
            'import/max-dependencies': 'off',
            'import/named': 'error',
            'import/namespace': 'off',
            'import/newline-after-import': 'error',
            'import/no-absolute-path': 'error',
            'import/no-amd': 'error',
            'import/no-anonymous-default-export': 'off',
            'import/no-commonjs': 'off',
            'import/no-cycle': 'error',
            'import/no-default-export': 'off',
            'import/no-duplicates': 'error',
            'import/no-dynamic-require': 'warn',
            'import/no-empty-named-blocks': 'off',
            'import/no-mutable-exports': 'warn',
            'import/no-named-as-default': 'warn',
            'import/no-named-as-default-member': 'error',
            'import/no-named-default': 'error',
            'import/no-named-export': 'off',
            'import/no-namespace': 'off',
            'import/no-nodejs-modules': 'off',
            'import/no-relative-parent-imports': 'off',
            'import/no-self-import': 'error',
            'import/no-unassigned-import': 'off',
            'import/no-webpack-loader-syntax': 'warn',
            'import/prefer-default-export': 'off',
            'import/unambiguous': 'off',
            ...rules,
        },
        overrides: Object.keys(commonjs).length ? [{files: ['**/*.{cjs,cts}'], rules: commonjs}] : [],
    };
}
