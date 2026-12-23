import type {OxfmtConfig} from 'oxfmt';

function createPreset(): OxfmtConfig {
    return {
        printWidth: 120,
        tabWidth: 4,
        semi: true,
        singleQuote: true,
        trailingComma: 'es5',
        arrowParens: 'avoid',
        bracketSpacing: false,
        endOfLine: 'lf',
        sortPackageJson: true,
        sortImports: {
            groups: [
                'value-builtin',
                'value-external',
                'value-internal',
                ['value-parent', 'value-sibling', 'value-index'],

                'type-builtin',
                'type-external',
                'type-internal',
                ['type-parent', 'type-sibling', 'type-index'],

                'unknown',
            ],
            newlinesBetween: false,
            partitionByNewline: false,
            ignoreCase: true,
            sortSideEffects: false,
        },
        jsdoc: {
            capitalizeDescriptions: false,
            commentLineStrategy: 'multiline',
        },
    };
}

function definedProperties(value: Record<string, unknown>) {
    return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined));
}

function isOptions(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const FEATURE_KEYS = ['sortImports', 'sortPackageJson', 'sortTailwindcss', 'jsdoc', 'svelte', 'astro'] as const;
const APPEND_LIST_KEYS = ['overrides', 'ignorePatterns', 'associations'] as const;

/**
 * Merge native formatter configs without adding presets or mutating inputs. Feature option objects merge by property;
 * nested arrays replace earlier arrays. Boolean feature values replace objects, and ordered root lists append.
 */
export function merge(...configs: OxfmtConfig[]): OxfmtConfig {
    return configs.reduce<OxfmtConfig>(
        // Preserve new upstream fields without interpreting their internal structure.
        (previous, config) => {
            const result: OxfmtConfig = {...previous, ...definedProperties(config)};

            for (const key of FEATURE_KEYS) {
                const before = previous[key];
                const after = config[key];
                if (isOptions(before) && isOptions(after)) {
                    Object.assign(result, {[key]: {...before, ...definedProperties(after)}});
                }
            }

            for (const key of APPEND_LIST_KEYS) {
                const after = config[key];
                if (after !== undefined) {
                    // Repeated entries can affect override/association precedence and ignore negation.
                    Object.assign(result, {[key]: [...(previous[key] ?? []), ...after]});
                }
            }

            return result;
        },
        {}
    );
}

/**
 * Build the default preset, then merge native configs in argument order. The preset sets `printWidth: 120`, `tabWidth:
 * 4`, `semi: true`, `singleQuote: true`, `trailingComma: 'es5'`, `arrowParens: 'avoid'`, `bracketSpacing: false`,
 * `endOfLine: 'lf'`, `sortPackageJson: true`, `jsdoc.capitalizeDescriptions: false`, `jsdoc.commentLineStrategy:
 * 'multiline'`, and a `sortImports` order that puts value imports before type imports without sorting side-effect
 * imports. Everything else keeps Oxfmt's own default.
 */
export function configure(...configs: OxfmtConfig[]): OxfmtConfig {
    return merge(createPreset(), ...configs);
}

export default configure;
