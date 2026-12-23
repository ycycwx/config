import type {OxlintConfig} from 'oxlint';

/**
 * Rule entries accepted by a module's `rules` option and by native configs.
 */
export type Rules = NonNullable<OxlintConfig['rules']>;

/**
 * Arrays replace defaults; callbacks can extend or edit a fresh copy.
 */
export type FilePatterns = readonly string[] | ((defaults: readonly string[]) => readonly string[]);

export interface FileScopeOptions {
    /**
     * Files to check. An empty array matches nothing.
     *
     * @defaultValue the owning module's file list
     */
    files?: FilePatterns;
    /**
     * Files to exclude from this module only. An empty array clears default exclusions.
     *
     * @defaultValue the owning module's exclusions
     */
    excludeFiles?: FilePatterns;
}

// Oxlint's glob matcher does not support Vitest's extglob syntax.
const EXTENSIONS = '{js,jsx,mjs,cjs,ts,tsx,mts,cts}';
export const TEST_FILES = [`**/*.{test,spec}.${EXTENSIONS}`];

// Oxlint accepts these prefixes as aliases: the ESLint-era one for its native TypeScript plugin, and an explicit
// `eslint/` for core rules.
const RULE_ALIASES: Record<string, string> = {
    '@typescript-eslint/': 'typescript/',
    'eslint/': '',
};

export function canonicalRuleName(name: string) {
    for (const [alias, prefix] of Object.entries(RULE_ALIASES)) {
        if (name.startsWith(alias)) {
            return prefix + name.slice(alias.length);
        }
    }
    return name;
}

/**
 * The same map with canonical rule names, later spellings replacing earlier ones. Oxlint does not reconcile two
 * spellings of one rule in a single map, so merging by raw key would leave the result to its internal ordering.
 */
export function canonicalRules<T extends Rules | undefined>(rules: T): T {
    if (rules === undefined) {
        return rules;
    }
    return Object.fromEntries(Object.entries(rules).map(([rule, value]) => [canonicalRuleName(rule), value])) as T;
}

/**
 * Preset exceptions minus the rules a module's `rules` option configures explicitly, so a project decision overrides
 * the module's own defaults inside the exception scope.
 */
export function defaultExceptions(exceptions: Rules, rules: Rules | undefined): Rules {
    const explicit = new Set(Object.keys(rules ?? {}).map(canonicalRuleName));
    return Object.fromEntries(Object.entries(exceptions).filter(([rule]) => !explicit.has(canonicalRuleName(rule))));
}

export function resolvePatterns(value: FilePatterns | undefined, defaults: readonly string[], name: string): string[] {
    const patterns = typeof value === 'function' ? value([...defaults]) : (value ?? defaults);
    if (
        !Array.isArray(patterns) ||
        !patterns.every((pattern: unknown): pattern is string => typeof pattern === 'string')
    ) {
        throw new TypeError(`${name} must be an array of file patterns or a function returning one`);
    }
    return [...patterns];
}
