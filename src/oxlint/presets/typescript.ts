import {defaultExceptions} from '../options.js';
import type {OxlintConfig} from 'oxlint';
import type {Rules} from '../options.js';

export interface TypeScriptConfigOptions {
    /**
     * Run rules that need type information. Requires `tsrs` (recommended) or `oxlint-tsgolint` in the consuming
     * project; set to `false` to run syntax checks without installing a type-aware backend.
     *
     * @defaultValue true
     */
    typeAware?: boolean;
    /**
     * Report TypeScript compiler diagnostics alongside lint diagnostics (equivalent to `--type-check`). Requires `tsrs`
     * or `oxlint-tsgolint`.
     *
     * @defaultValue false
     */
    typeCheck?: boolean;
    /**
     * Rule changes applied to TypeScript files, including type-aware rules. Rules set here also override the preset's
     * `.cts` exceptions for `require()`; `.cjs` files keep them.
     */
    rules?: Rules;
}

// Compiled to CommonJS, so `require()` is the module syntax rather than a leak.
const COMMONJS_EXCEPTIONS = {
    'typescript/no-require-imports': 'off',
    'typescript/no-var-requires': 'off',
} satisfies Rules;

const TYPE_AWARE_RULES = {
    'typescript/await-thenable': 'warn',
    'typescript/consistent-return': 'off',
    'typescript/consistent-type-exports': 'error',
    'typescript/dot-notation': [
        'error',
        {
            allowIndexSignaturePropertyAccess: true,
            allowKeywords: true,
            allowPattern: '',
            allowPrivateClassPropertyAccess: false,
            allowProtectedClassPropertyAccess: false,
        },
    ],
    'typescript/no-array-delete': 'error',
    'typescript/no-base-to-string': 'error',
    'typescript/no-confusing-void-expression': 'off',
    'typescript/no-deprecated': 'error',
    'typescript/no-duplicate-type-constituents': 'error',
    'typescript/no-floating-promises': ['error', {ignoreVoid: true}],
    'typescript/no-for-in-array': 'error',
    'typescript/no-generated-empty-object-type': 'error',
    'typescript/no-implied-eval': 'error',
    'typescript/no-meaningless-void-operator': 'off',
    'typescript/no-misused-promises': 'off',
    'typescript/no-misused-spread': 'error',
    'typescript/no-mixed-enums': 'error',
    'typescript/no-redundant-type-constituents': 'error',
    'typescript/no-unnecessary-boolean-literal-compare': 'error',
    'typescript/no-unnecessary-condition': 'error',
    'typescript/no-unnecessary-qualifier': 'error',
    'typescript/no-unnecessary-template-expression': 'error',
    'typescript/no-unnecessary-type-arguments': 'off',
    'typescript/no-unnecessary-type-assertion': 'error',
    'typescript/no-unnecessary-type-conversion': 'off',
    'typescript/no-unnecessary-type-parameters': 'off',
    'typescript/no-unsafe-argument': 'error',
    'typescript/no-unsafe-assignment': 'warn',
    'typescript/no-unsafe-call': 'error',
    'typescript/no-unsafe-enum-assignment': 'off',
    'typescript/no-unsafe-enum-comparison': 'error',
    'typescript/no-unsafe-member-access': 'error',
    'typescript/no-unsafe-return': 'error',
    'typescript/no-unsafe-type-assertion': 'off',
    'typescript/no-unsafe-unary-minus': 'error',
    'typescript/no-useless-default-assignment': 'off',
    'typescript/non-nullable-type-assertion-style': 'off',
    'typescript/only-throw-error': 'error',
    'typescript/prefer-find': 'off',
    'typescript/prefer-includes': 'warn',
    'typescript/prefer-nullish-coalescing': 'warn',
    'typescript/prefer-optional-chain': 'warn',
    'typescript/prefer-promise-reject-errors': 'error',
    'typescript/prefer-readonly': 'error',
    'typescript/prefer-readonly-parameter-types': 'off',
    'typescript/prefer-reduce-type-parameter': 'error',
    'typescript/prefer-regexp-exec': 'warn',
    'typescript/prefer-return-this-type': 'off',
    'typescript/prefer-string-starts-ends-with': 'error',
    'typescript/promise-function-async': 'off',
    'typescript/related-getter-setter-pairs': 'off',
    'typescript/require-array-sort-compare': 'off',
    'typescript/require-await': 'off',
    'typescript/restrict-plus-operands': 'off',
    'typescript/restrict-template-expressions': 'off',
    'typescript/return-await': ['error', 'error-handling-correctness-only'],
    'typescript/strict-boolean-expressions': 'off',
    'typescript/strict-void-return': 'off',
    'typescript/switch-exhaustiveness-check': 'error',
    'typescript/unbound-method': 'off',
    'typescript/use-unknown-in-catch-callback-variable': 'error',
} satisfies NonNullable<OxlintConfig['rules']>;

const SYNTAX_RULES: NonNullable<OxlintConfig['rules']> = {
    // Aligned with src/eslint/typescript.ts.
    // Not yet supported natively in Oxlint: typescript/naming-convention, typescript/member-ordering.
    'typescript/adjacent-overload-signatures': 'error',
    'typescript/array-type': ['error', {default: 'array-simple', readonly: 'array-simple'}],
    'typescript/ban-ts-comment': 'error',
    'typescript/ban-tslint-comment': 'off',
    'typescript/ban-types': 'off',
    'typescript/class-literal-property-style': 'error',
    'typescript/consistent-generic-constructors': ['error', 'constructor'],
    'typescript/consistent-indexed-object-style': 'error',
    'typescript/consistent-type-assertions': 'error',
    'typescript/consistent-type-definitions': ['error', 'interface'],
    'typescript/consistent-type-imports': [
        'error',
        {
            prefer: 'type-imports',
            fixStyle: 'separate-type-imports',
        },
    ],
    'typescript/explicit-function-return-type': 'off',
    'typescript/explicit-member-accessibility': ['error', {accessibility: 'no-public'}],
    'typescript/explicit-module-boundary-types': 'off',
    'typescript/method-signature-style': ['error', 'property'],
    'typescript/no-confusing-non-null-assertion': 'off',
    'typescript/no-duplicate-enum-values': 'error',
    'typescript/no-dynamic-delete': 'off',
    'typescript/no-empty-interface': 'warn',
    'typescript/no-empty-object-type': 'error',
    'typescript/no-explicit-any': 'off',
    'typescript/no-extra-non-null-assertion': 'error',
    'typescript/no-extraneous-class': 'error',
    'typescript/no-import-type-side-effects': 'error',
    'typescript/no-inferrable-types': 'off',
    'typescript/no-invalid-void-type': 'error',
    'typescript/no-misused-new': 'error',
    'typescript/no-namespace': 'error',
    'typescript/no-non-null-asserted-nullish-coalescing': 'error',
    'typescript/no-non-null-asserted-optional-chain': 'error',
    'typescript/no-non-null-assertion': 'off',
    'typescript/no-require-imports': 'error',
    'typescript/no-restricted-types': 'off',
    'typescript/no-this-alias': 'error',
    'typescript/no-unnecessary-parameter-property-assignment': 'off',
    'typescript/no-unnecessary-type-constraint': 'error',
    'typescript/no-unsafe-declaration-merging': 'error',
    'typescript/no-unsafe-function-type': 'error',
    'typescript/no-useless-empty-export': 'off',
    'typescript/no-var-requires': 'error',
    'typescript/no-wrapper-object-types': 'error',
    'typescript/parameter-properties': 'off',
    'typescript/prefer-as-const': 'error',
    'typescript/prefer-enum-initializers': 'off',
    'typescript/prefer-for-of': 'error',
    'typescript/prefer-function-type': 'error',
    'typescript/prefer-literal-enum-member': 'off',
    'typescript/prefer-namespace-keyword': 'error',
    'typescript/prefer-ts-expect-error': 'error',
    'typescript/triple-slash-reference': 'error',
    'typescript/unified-signatures': 'warn',
    // Disable Oxlint's default type-aware rules outside the TypeScript override.
    ...Object.fromEntries(Object.keys(TYPE_AWARE_RULES).map(rule => [rule, 'off'] as const)),
};

const TS_OVERRIDE_CORE_RULES: NonNullable<OxlintConfig['rules']> = {
    // TypeScript owns these checks; keep them enabled for JavaScript.
    'constructor-super': 'off',
    'getter-return': 'off',
    'no-class-assign': 'off',
    'no-const-assign': 'off',
    'no-dupe-class-members': 'error',
    'no-dupe-keys': 'off',
    'no-func-assign': 'off',
    'no-import-assign': 'off',
    'no-obj-calls': 'off',
    'no-setter-return': 'off',
    'no-this-before-super': 'off',
    'no-unreachable': 'off',
    'no-unsafe-negation': 'off',
    'no-with': 'off',
    'no-redeclare': 'error',
    'no-undef': 'off',
    // Core extension rules enabled for TypeScript in src/eslint/typescript.ts
    'init-declarations': 'error',
    'no-array-constructor': 'error',
    'no-unused-vars': ['error', {vars: 'all', args: 'after-used', ignoreRestSiblings: true}],
    'no-use-before-define': 'error',
    'no-useless-constructor': 'error',
};

export function createTypeScriptConfig(options: TypeScriptConfigOptions = {}): OxlintConfig {
    const commonjs = defaultExceptions(COMMONJS_EXCEPTIONS, options.rules);
    return {
        plugins: ['typescript'],
        rules: structuredClone(SYNTAX_RULES),
        overrides: [
            {
                files: ['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts'],
                rules: {
                    // Avoid duplicate reports from the type-aware extension; keep the core fallback in syntax-only
                    // mode.
                    ...(options.typeAware === false ? {} : {'no-implied-eval': 'off' as const}),
                    ...structuredClone(TS_OVERRIDE_CORE_RULES),
                    // Rule options are objects; clone so returned configs never share them across calls.
                    ...structuredClone(TYPE_AWARE_RULES),
                    ...options.rules,
                },
            },
            // JavaScript stays exempt; the module's `rules` option only targets TypeScript files.
            {files: ['**/*.cjs'], rules: {...COMMONJS_EXCEPTIONS}},
            ...(Object.keys(commonjs).length ? [{files: ['**/*.cts'], rules: commonjs}] : []),
        ],
    };
}
