import {resolvePatterns, TEST_FILES} from '../options.js';
import type {OxlintConfig} from 'oxlint';
import type {FileScopeOptions, Rules} from '../options.js';

/**
 * File scope defaults to `.test.*` and `.spec.*` files in any directory, across the `js`, `jsx`, `mjs`, `cjs`, `ts`,
 * `tsx`, `mts`, and `cts` extensions, with no exclusions.
 */
export interface VitestConfigOptions extends FileScopeOptions {
    /**
     * Declare Vitest globals in selected files. The test runner must enable globals separately.
     *
     * @defaultValue false
     */
    globals?: boolean;
    /**
     * Rule changes applied to the selected test files.
     */
    rules?: Rules;
}

export function createVitestConfig(options: VitestConfigOptions = {}): OxlintConfig {
    const files = resolvePatterns(options.files, TEST_FILES, 'vitest.files');
    const excludeFiles = resolvePatterns(options.excludeFiles, [], 'vitest.excludeFiles');
    if (files.length === 0) {
        return {};
    }

    return {
        overrides: [
            {
                files,
                excludeFiles,
                plugins: ['vitest'],
                ...(options.globals ? {env: {vitest: true}} : {}),
                rules: {
                    // Keep related scenarios together and allow parameterized callbacks and loosely typed mocks.
                    'max-lines': 'off',
                    'max-lines-per-function': 'off',
                    'max-params': 'off',
                    'max-statements': 'off',
                    // Mocks may need anonymous normal functions for construction or dynamic `this`.
                    'func-names': 'off',
                    'typescript/no-unsafe-argument': 'off',
                    'typescript/no-unsafe-assignment': 'off',
                    'typescript/no-unsafe-call': 'off',
                    'typescript/no-unsafe-member-access': 'off',
                    'typescript/no-unsafe-return': 'off',
                    'react/display-name': 'off',
                    'react/prefer-function-component': 'off',
                    'react/no-object-type-as-default-prop': 'off',
                    'react/globals': 'off',
                    'react/hooks': 'off',
                    'react/immutability': 'off',
                    'react/purity': 'off',
                    'react/refs': 'off',
                    // One test verb everywhere instead of the plugin's mixed top-level `test` / nested `it` default.
                    'vitest/consistent-test-it': ['error', {fn: 'it', withinDescribe: 'it'}],
                    // Wildcards count Vitest's own `assert`, `assert.*`, `expectTypeOf`, and project helpers
                    // named `expect*` / `assert*` as assertions; a test with none of them is still reported.
                    'vitest/expect-expect': ['error', {assertFunctionNames: ['expect*', 'assert*']}],
                    'vitest/hoisted-apis-on-top': 'error',
                    'vitest/max-nested-describe': 'error',
                    'vitest/no-conditional-expect': 'error',
                    'vitest/no-conditional-tests': 'error',
                    'vitest/no-disabled-tests': 'error',
                    'vitest/no-duplicate-hooks': 'error',
                    'vitest/no-focused-tests': 'error',
                    'vitest/no-identical-title': 'error',
                    'vitest/no-standalone-expect': 'error',
                    'vitest/no-test-return-statement': 'error',
                    'vitest/prefer-mock-promise-shorthand': 'error',
                    'vitest/prefer-snapshot-hint': 'error',
                    'vitest/prefer-spy-on': 'error',
                    'vitest/require-awaited-expect-poll': 'error',
                    'vitest/require-local-test-context-for-concurrent-snapshots': 'error',
                    'vitest/require-mock-type-parameters': 'off',
                    'vitest/require-to-throw-message': 'error',
                    'vitest/valid-describe-callback': 'error',
                    'vitest/valid-expect': ['error', {maxArgs: 2}],
                    'vitest/valid-expect-in-promise': 'error',
                    'vitest/valid-title': 'error',
                    'vitest/warn-todo': 'off',
                    ...options.rules,
                },
            },
        ],
    };
}
