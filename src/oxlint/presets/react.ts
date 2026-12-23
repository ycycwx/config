import type {OxlintConfig} from 'oxlint';
import type {Rules} from '../options.js';

export interface ReactConfigOptions {
    /**
     * Report compiler optimization blockers, implementation limitations, and internal errors. Does not enable the
     * build-time compiler.
     *
     * @defaultValue false
     */
    compiler?: boolean;
    /**
     * Rule changes for the React preset. These rules apply to all files, like the second argument of `configure`.
     */
    rules?: Rules;
}

export function createReactConfig({compiler = false, rules}: ReactConfigOptions = {}): OxlintConfig {
    return {
        plugins: ['react'],
        rules: {
            // Aligned with src/eslint/react.ts + React Compiler rules.
            // Not yet supported natively in Oxlint: react/no-deprecated, react/prefer-stateless-function
            // (covered by react/prefer-function-component), react/prop-types, react/require-default-props,
            // react/require-optimization, react/sort-comp, react/sort-prop-types, react/jsx-uses-vars,
            // react/forbid-foreign-prop-types, react/default-props-match-prop-types.
            'react/button-has-type': 'off',
            'react/capitalized-calls': 'error',
            'react/checked-requires-onchange-or-readonly': 'off',
            'react/display-name': 'off',
            'react/error-boundaries': 'error',
            'react/exhaustive-deps': 'error',
            'react/exhaustive-effect-dependencies': 'off',
            'react/forbid-component-props': 'off',
            'react/forbid-dom-props': 'off',
            'react/forbid-elements': 'off',
            'react/forward-ref-uses-ref': 'off',
            'react/function-component-definition': 'off',
            'react/globals': 'error',
            'react/hook-use-state': 'off',
            'react/hooks': 'error',
            'react/iframe-missing-sandbox': 'off',
            'react/immutability': 'error',
            'react/incompatible-library': 'error',
            'react/invariant': compiler ? 'error' : 'off',
            'react/jsx-boolean-value': ['error', 'never'],
            'react/jsx-curly-brace-presence': [
                'error',
                {
                    props: 'never',
                    children: 'never',
                    propElementValues: 'always',
                },
            ],
            'react/jsx-filename-extension': ['error', {extensions: ['.js', '.jsx', '.es', '.tsx']}],
            'react/jsx-fragments': ['error', 'syntax'],
            'react/jsx-handler-names': 'off',
            'react/jsx-key': 'error',
            'react/jsx-max-depth': 'off',
            'react/jsx-no-comment-textnodes': 'warn',
            'react/jsx-no-constructed-context-values': 'off',
            'react/jsx-no-duplicate-props': 'error',
            'react/jsx-no-literals': 'off',
            'react/jsx-no-script-url': 'error',
            'react/jsx-no-target-blank': 'error',
            'react/jsx-no-undef': 'error',
            'react/jsx-no-useless-fragment': 'error',
            'react/jsx-pascal-case': ['error', {allowAllCaps: true}],
            'react/jsx-props-no-spread-multi': 'error',
            'react/jsx-props-no-spreading': 'off',
            'react/memo-dependencies': 'error',
            'react/no-array-index-key': 'error',
            'react/no-children-prop': 'error',
            'react/no-clone-element': 'off',
            'react/no-danger': 'warn',
            'react/no-danger-with-children': 'error',
            'react/no-deriving-state-in-effects': 'error',
            'react/no-did-mount-set-state': 'off',
            'react/no-did-update-set-state': 'off',
            'react/no-direct-mutation-state': 'error',
            'react/no-find-dom-node': 'warn',
            'react/no-is-mounted': 'error',
            'react/no-multi-comp': ['error', {ignoreStateless: true}],
            'react/no-namespace': 'off',
            'react/no-object-type-as-default-prop': 'error',
            'react/no-react-children': 'off',
            'react/no-redundant-should-component-update': 'off',
            'react/no-render-return-value': 'error',
            'react/no-set-state': 'off',
            'react/no-string-refs': 'error',
            'react/no-this-in-sfc': 'off',
            'react/no-unescaped-entities': 'error',
            'react/no-unknown-property': 'error',
            'react/no-unsafe': 'off',
            'react/no-unstable-nested-components': 'off',
            'react/no-will-update-set-state': 'error',
            'react/only-export-components': 'off',
            'react/prefer-es6-class': ['error', 'always'],
            'react/prefer-function-component': 'error',
            'react/preserve-manual-memoization': compiler ? 'error' : 'off',
            'react/purity': 'error',
            'react/react-in-jsx-scope': 'off',
            'react/refs': 'error',
            'react/require-render-return': 'error',
            'react/rule-suppression': 'error',
            'react/rules-of-hooks': 'error',
            'react/self-closing-comp': ['error', {component: true, html: false}],
            'react/set-state-in-effect': 'error',
            'react/set-state-in-render': 'error',
            'react/state-in-constructor': 'off',
            'react/static-components': 'error',
            'react/style-prop-object': 'error',
            'react/syntax': 'error',
            'react/todo': compiler ? 'error' : 'off',
            'react/unsupported-syntax': compiler ? 'error' : 'off',
            'react/use-memo': 'error',
            'react/void-dom-elements-no-children': 'error',
            'react/void-use-memo': 'error',
            ...rules,
        },
    };
}
