import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {canonicalRuleName} from './options.js';
import type {OxlintConfig} from 'oxlint';
import type {Rules} from './options.js';

export interface ModulePreset {
    name: string;
    config: OxlintConfig;
}

export interface ModuleRules {
    module: string;
    rules: Rules;
    /**
     * Whether the module applies its `rules` inside a file scope. Unscoped modules (import, react) merge them into the
     * root, so they follow root placement checks.
     */
    scoped: boolean;
}

function pluginOf(rule: string) {
    const index = rule.lastIndexOf('/');
    return index === -1 ? undefined : rule.slice(0, index);
}

function isEnabled(value: Rules[string]) {
    const severity = Array.isArray(value) ? value[0] : value;
    return severity !== 'off' && severity !== 'allow' && severity !== 0;
}

let knownRules: ReadonlySet<string> | null | undefined = undefined;

/**
 * Rule names of the installed Oxlint, read from its configuration schema. Core rules are listed without a prefix and
 * plugin rules with theirs, which is exactly how Oxlint resolves a bare name. Returns null when the schema is not
 * available, in which case name checks are skipped and Oxlint's own resolution applies.
 */
function loadKnownRules(): ReadonlySet<string> | null {
    if (knownRules !== undefined) {
        return knownRules;
    }
    try {
        const require = createRequire(import.meta.url);
        const schemaPath = join(dirname(require.resolve('oxlint/package.json')), 'configuration_schema.json');
        const schema = JSON.parse(readFileSync(schemaPath, 'utf8')) as {
            definitions?: {DummyRuleMap?: {properties?: Record<string, unknown>}};
        };
        const properties = schema.definitions?.DummyRuleMap?.properties;
        knownRules = properties ? new Set(Object.keys(properties)) : null;
    } catch {
        knownRules = null;
    }
    return knownRules;
}

function collectRootRules(config: OxlintConfig, into: Set<string>, declared: Set<string>) {
    for (const [rule, value] of Object.entries(config.rules ?? {})) {
        const canonical = canonicalRuleName(rule);
        declared.add(canonical);
        if (isEnabled(value)) {
            into.add(canonical);
        }
    }
    for (const parent of config.extends ?? []) {
        collectRootRules(parent, into, declared);
    }
}

function collectScopedRules(config: OxlintConfig, module: string, into: Map<string, string>, declared: Set<string>) {
    for (const override of config.overrides ?? []) {
        for (const rule of Object.keys(override.rules ?? {})) {
            const canonical = canonicalRuleName(rule);
            declared.add(canonical);
            // Only a module's own plugin rules belong exclusively to its file scope; core rules enabled in a
            // TypeScript override (like `no-unused-vars`) remain legitimate at the root for JavaScript files.
            if (pluginOf(canonical) === module) {
                into.set(canonical, module);
            }
        }
    }
    for (const parent of config.extends ?? []) {
        collectScopedRules(parent, module, into, declared);
    }
}

function placementHint(module: string, rule: string) {
    return `Set it in ${module}: { rules: { '${rule}': ... } } instead.`;
}

// Plugins that only the module of the same name enables; Oxlint silently ignores their rules otherwise.
const MODULE_PLUGINS: ReadonlySet<string> = new Set(['import', 'react', 'typescript', 'vitest']);
// Vitest registers its plugin inside the selected test-file override, so another override cannot inherit it merely by
// enabling the module. Other module plugins are registered at the root.
const OVERRIDE_SCOPED_PLUGINS: ReadonlySet<string> = new Set(['vitest']);

// What Oxlint loads for a config that omits `plugins`. The root of `configure` sets `plugins: []`, so this only
// applies to configs the project inherits through `extends`.
const OXLINT_DEFAULT_PLUGINS = ['eslint', 'typescript', 'unicorn', 'oxc'];

type Override = NonNullable<OxlintConfig['overrides']>[number];

/**
 * Plugin names a config or override registers, or false when a JS plugin registered by specifier alone hides its name
 * and the check must be skipped rather than misfire.
 */
function addPluginNames(source: Pick<Override, 'plugins' | 'jsPlugins'>, names: Set<string>, defaults: string[]) {
    for (const plugin of source.plugins ?? defaults) {
        names.add(plugin);
    }
    for (const plugin of source.jsPlugins ?? []) {
        if (typeof plugin === 'string') {
            // Oxlint takes the namespace from the plugin's own `meta.name`, which a path, a scoped package or an npm
            // alias does not reveal.
            return false;
        }
        names.add(plugin.name);
    }
    return true;
}

// Parents first, so a later root rule wins and file overrides keep their original order.
function* configsInOrder(config: OxlintConfig): Generator<OxlintConfig> {
    for (const parent of config.extends ?? []) {
        yield* configsInOrder(parent);
    }
    yield config;
}

interface RuleEntry {
    rule: string;
    location: string | undefined;
    scoped: boolean;
}

function assertValidRuleName(
    entry: RuleEntry,
    canonical: string,
    declared: ReadonlySet<string>,
    scopedOnly: ReadonlyMap<string, string>
) {
    if (canonical.includes('/')) {
        return;
    }
    const known = loadKnownRules();
    if (!known || known.has(canonical)) {
        return;
    }
    const candidates = [...new Set([...declared, ...known])].filter(name => name.endsWith(`/${canonical}`));
    const preferred: string | undefined =
        candidates.find(name => pluginOf(name) === entry.location) ?? candidates.at(0);
    if (preferred === undefined) {
        throw new TypeError(`Unknown rule "${entry.rule}". Oxlint has no core rule with this name.`);
    }
    const module = entry.scoped ? undefined : scopedOnly.get(preferred);
    const alternatives =
        candidates.length > 1 ? ` (or ${candidates.filter(name => name !== preferred).join(', ')})` : '';
    const suffix = module === undefined ? '.' : `. ${placementHint(module, preferred)}`;
    throw new TypeError(
        `Unknown rule "${entry.rule}". Plugin rules need their prefix: use "${preferred}"${alternatives}${suffix}`
    );
}

function collectScopedOnlyRules(presets: readonly ModulePreset[]) {
    const rootRules = new Set<string>();
    const scopedRules = new Map<string, string>();
    const declared = new Set<string>();
    for (const {name, config} of presets) {
        collectRootRules(config, rootRules, declared);
        collectScopedRules(config, name, scopedRules, declared);
    }
    const scopedOnly = new Map([...scopedRules].filter(([rule]) => !rootRules.has(rule)));
    return {declared, scopedOnly};
}

/**
 * Validate project rule names and placement against the generated presets.
 *
 * - Bare names must be Oxlint core rules; plugin rules need their prefix, since Oxlint resolves a bare name to whatever
 *   plugin happens to define it first.
 * - A rule that only lives inside a module's file scope never takes effect from the root, because Oxlint's file overrides
 *   take precedence over root rules; the module's `rules` option is the intended place for it.
 */
export function validateRules(
    presets: readonly ModulePreset[],
    configs: readonly OxlintConfig[],
    moduleRules: readonly ModuleRules[] = []
) {
    const entries: RuleEntry[] = [
        ...configs.flatMap(config =>
            Object.keys(config.rules ?? {}).map(rule => ({rule, location: undefined, scoped: false}))
        ),
        ...moduleRules.flatMap(({module, rules, scoped}) =>
            Object.keys(rules).map(rule => ({rule, location: module, scoped}))
        ),
    ];

    if (entries.length === 0) {
        return;
    }
    const {declared, scopedOnly} = collectScopedOnlyRules(presets);
    for (const entry of entries) {
        const canonical = canonicalRuleName(entry.rule);
        assertValidRuleName(entry, canonical, declared, scopedOnly);
        if (!entry.scoped && scopedOnly.has(canonical)) {
            const module = scopedOnly.get(canonical) ?? '';
            const placement = entry.location === undefined ? 'a root rule' : `a rule in ${entry.location}: { rules }`;
            throw new TypeError(
                `Rule "${entry.rule}" only applies to files selected by the ${module} module, ` +
                    `so ${placement} never takes effect. ` +
                    placementHint(module, canonical)
            );
        }
    }
}

function collectEffective(config: OxlintConfig) {
    const globallyLoaded = new Set<string>();
    const root = new Map<string, Rules[string]>();
    const overrides: Override[] = [];
    for (const fragment of configsInOrder(config)) {
        if (!addPluginNames(fragment, globallyLoaded, fragment === config ? [] : OXLINT_DEFAULT_PLUGINS)) {
            return;
        }
        for (const override of fragment.overrides ?? []) {
            if (!addPluginNames({jsPlugins: override.jsPlugins}, globallyLoaded, [])) {
                return;
            }
            overrides.push(override);
        }
        for (const [rule, value] of Object.entries(fragment.rules ?? {})) {
            root.set(canonicalRuleName(rule), value);
        }
    }

    return {globallyLoaded, root, overrides};
}

/**
 * Validate that every rule the generated config enables has its plugin loaded. Oxlint silently ignores rules of a
 * plugin it has not loaded. Root rules honor later spellings, modules and `extends`; empty file scopes are skipped.
 * Scoped native plugin rules are checked per override, even if a later override turns them off. They need a global
 * registration or one in that override: separate overrides do not share native plugin registrations. JS plugins are
 * registered globally, including those declared in overrides.
 */
export function validatePlugins(config: OxlintConfig, modules: readonly ModulePreset[]) {
    const effective = collectEffective(config);
    if (!effective) {
        return;
    }
    const {globallyLoaded, root, overrides} = effective;
    const scopedModules = new Set(
        modules
            .filter(({name, config: preset}) => preset.overrides?.some(o => o.plugins?.some(plugin => plugin === name)))
            .map(({name}) => name)
    );

    const check = (rule: string, value: Rules[string], loaded: ReadonlySet<string>, override?: Override) => {
        const plugin = pluginOf(canonicalRuleName(rule));
        if (
            plugin !== undefined &&
            MODULE_PLUGINS.has(plugin) &&
            !loaded.has(plugin) &&
            (isEnabled(value) || (override !== undefined && scopedModules.has(plugin)))
        ) {
            if (override !== undefined && (scopedModules.has(plugin) || OVERRIDE_SCOPED_PLUGINS.has(plugin))) {
                const files = override.files.map(pattern => JSON.stringify(pattern)).join(', ');
                throw new TypeError(
                    `Rule "${rule}" in override for ${files} needs plugins: ['${plugin}'] in that override; ` +
                        'otherwise Oxlint ignores it.'
                );
            }
            throw new TypeError(
                `Rule "${rule}" needs the ${plugin} module, which is not enabled, so Oxlint ignores it. ` +
                    `Add ${plugin}: true to the first argument.`
            );
        }
    };

    for (const [rule, value] of root) {
        check(rule, value, globallyLoaded);
    }

    for (const override of overrides) {
        const excluded = new Set(override.excludeFiles ?? []);
        if (override.files.every(pattern => excluded.has(pattern))) {
            continue;
        }
        const loaded = new Set([...globallyLoaded, ...(override.plugins ?? [])]);
        for (const [rule, value] of Object.entries(override.rules ?? {})) {
            check(rule, value, loaded, override);
        }
    }
}
