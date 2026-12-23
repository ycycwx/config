import {canonicalRules} from './options.js';
import {createBaseConfig} from './presets/base.js';
import {createImportConfig} from './presets/import.js';
import {createReactConfig} from './presets/react.js';
import {createTypeScriptConfig} from './presets/typescript.js';
import {createVitestConfig} from './presets/vitest.js';
import {validatePlugins, validateRules} from './validate.js';
import type {OxlintConfig} from 'oxlint';
import type {Rules} from './options.js';
import type {ImportConfigOptions} from './presets/import.js';
import type {ReactConfigOptions} from './presets/react.js';
import type {TypeScriptConfigOptions} from './presets/typescript.js';
import type {VitestConfigOptions} from './presets/vitest.js';
import type {ModulePreset, ModuleRules} from './validate.js';

export interface ConfigureOptions {
    /**
     * Enable Node.js global environment (`env.node = true`).
     *
     * @defaultValue false
     */
    node?: boolean;
    /**
     * Enable browser global environment (`env.browser = true`). Defaults to `true` when `react` is enabled.
     *
     * @defaultValue false
     */
    browser?: boolean;
    /**
     * Import and export checks. Set `false` to disable.
     *
     * @defaultValue true
     */
    import?: boolean | ImportConfigOptions;
    /**
     * TypeScript checks. Set `true` or an options object to enable. Type-aware rules require `tsrs` or
     * `oxlint-tsgolint`; set `typeAware: false` to omit them.
     *
     * @defaultValue false
     */
    typescript?: boolean | TypeScriptConfigOptions;
    /**
     * React, Hooks, and React Compiler lint rules. Set `true` or an options object to enable.
     *
     * @defaultValue false
     */
    react?: boolean | ReactConfigOptions;
    /**
     * Vitest checks and test-file exceptions. Set `true` to enable them for `.test.*` and `.spec.*` files.
     *
     * @defaultValue false
     */
    vitest?: boolean | VitestConfigOptions;
}

export type {FilePatterns, FileScopeOptions, Rules} from './options.js';
export type {ImportConfigOptions} from './presets/import.js';
export type {ReactConfigOptions} from './presets/react.js';
export type {TypeScriptConfigOptions} from './presets/typescript.js';
export type {VitestConfigOptions} from './presets/vitest.js';

const ALLOWED_OPTIONS: ReadonlySet<string> = new Set(['node', 'browser', 'import', 'typescript', 'react', 'vitest']);

// Modules whose `rules` option applies inside a file scope rather than at the root.
const SCOPED_MODULES: ReadonlySet<'import' | 'typescript' | 'react' | 'vitest'> = new Set(['typescript', 'vitest']);

function toOptions<T extends {rules?: Rules}>(value: true | T | undefined): T {
    const options = (value === true || value === undefined ? {} : value) as T;
    // Presets spread these into maps that use canonical names.
    return options.rules ? {...options, rules: canonicalRules(options.rules)} : options;
}

const MAP_KEYS = ['categories', 'env', 'globals', 'settings', 'options'] as const;
const LIST_KEYS = ['extends', 'overrides', 'ignorePatterns'] as const;

function mergeJsPlugins(
    previous: OxlintConfig['jsPlugins'],
    next: OxlintConfig['jsPlugins']
): NonNullable<OxlintConfig['jsPlugins']> {
    const plugins = [...(previous ?? []), ...(next ?? [])];
    // Retain different registrations so Oxlint can diagnose name conflicts.
    return [
        ...new Map(
            plugins.map(plugin => [
                JSON.stringify(typeof plugin === 'string' ? [plugin] : [plugin.name, plugin.specifier]),
                plugin,
            ])
        ).values(),
    ];
}

function mergeMaps(result: OxlintConfig, previous: OxlintConfig, config: OxlintConfig) {
    for (const key of MAP_KEYS) {
        if (previous[key] !== undefined || config[key] !== undefined) {
            Object.assign(result, {[key]: {...previous[key], ...config[key]}});
        }
    }
}

function mergeLists(result: OxlintConfig, previous: OxlintConfig, config: OxlintConfig) {
    for (const key of LIST_KEYS) {
        if (previous[key] !== undefined || config[key] !== undefined) {
            // Repeated patterns can change ignore negation or override precedence.
            Object.assign(result, {[key]: [...(previous[key] ?? []), ...(config[key] ?? [])]});
        }
    }
}

function mergeConfig(previous: OxlintConfig, config: OxlintConfig): OxlintConfig {
    // Preserve upstream fields that this version does not handle specially.
    const result: OxlintConfig = {...previous, ...config};
    mergeMaps(result, previous, config);
    mergeLists(result, previous, config);

    if (previous.rules !== undefined || config.rules !== undefined) {
        result.rules = {...previous.rules, ...canonicalRules(config.rules)};
    }

    if (previous.plugins !== undefined || config.plugins !== undefined) {
        result.plugins = [...new Set([...(previous.plugins ?? []), ...(config.plugins ?? [])])];
    }

    if (previous.jsPlugins != null || config.jsPlugins != null) {
        result.jsPlugins = mergeJsPlugins(previous.jsPlugins, config.jsPlugins);
    }

    return result;
}

/**
 * Combine native configs without adding presets or mutating the inputs. Maps merge by key, rules by canonical rule
 * name; ordered lists append; plugin registrations deduplicate. Settings values and rule entries are replaced as a
 * whole, not deep-merged. Nested extends retain Oxlint's native inheritance semantics.
 */
export function merge(...configs: OxlintConfig[]): OxlintConfig {
    return configs.reduce<OxlintConfig>(mergeConfig, {});
}

function assertKnownOptions(options: ConfigureOptions) {
    for (const key of Object.keys(options)) {
        if (!ALLOWED_OPTIONS.has(key)) {
            throw new TypeError(
                `Unknown configure option "${key}". Put native project fields in the second or later arguments.`
            );
        }
    }
}

function resolveEnv(options: ConfigureOptions): OxlintConfig['env'] {
    const env: NonNullable<OxlintConfig['env']> = {};
    if (options.node) {
        env.node = true;
    }
    if (options.browser ?? Boolean(options.react)) {
        env.browser = true;
    }
    return Object.keys(env).length > 0 ? env : undefined;
}

function collectModuleRules(options: ConfigureOptions): ModuleRules[] {
    return (['import', 'typescript', 'react', 'vitest'] as const).flatMap(module => {
        const value = options[module];
        return typeof value === 'object' && value.rules
            ? [{module, rules: canonicalRules(value.rules), scoped: SCOPED_MODULES.has(module)}]
            : [];
    });
}

function mergeRoot(
    options: ConfigureOptions,
    ts: TypeScriptConfigOptions | undefined,
    configs: readonly OxlintConfig[]
) {
    const env = resolveEnv(options);

    // An omitted plugin list contributes Oxlint defaults, including TypeScript.
    // Keep environments on the root; inherited root env maps are not retained by Oxlint.
    return merge(
        {
            plugins: [],
            ...(env ? {env} : {}),
            extends: [],
            // Unused disable reporting only works in the root configuration.
            options: {
                reportUnusedDisableDirectives: 'error',
                ...(ts ? {typeAware: ts.typeAware ?? true} : {}),
                ...(ts?.typeCheck === undefined ? {} : {typeCheck: ts.typeCheck}),
            },
        },
        ...configs
    );
}

/**
 * Build the selected presets, then merge native project configs in argument order. The base preset and the `import`
 * module are on unless set to `false`; `node`, `browser`, `typescript`, `react`, and `vitest` are off unless enabled.
 *
 * Project `rules`, `settings`, and `ignorePatterns` belong in later arguments, not in `options`. Root rules follow
 * Oxlint's native precedence, so rules that a module enables only within its file scope belong in that module's `rules`
 * option; misplaced ones throw.
 */
export function configure(options: ConfigureOptions = {}, ...configs: OxlintConfig[]): OxlintConfig {
    assertKnownOptions(options);

    const ts = options.typescript ? toOptions(options.typescript) : undefined;
    const base = createBaseConfig();
    const modules: ModulePreset[] = [{name: 'base', config: base}];
    const presets: OxlintConfig[] = [base];
    const config = mergeRoot(options, ts, configs);

    // Unscoped modules merge project rules into their root, so validation inspects the preset without them; otherwise
    // a project rule would pass as a preset default.
    if (options.import !== false) {
        const importOptions = toOptions(options.import);
        modules.push({name: 'import', config: createImportConfig({...importOptions, rules: undefined})});
        presets.push(createImportConfig(importOptions));
    }

    if (ts) {
        // Use the final root option when selecting syntax fallbacks.
        const preset = createTypeScriptConfig({rules: ts.rules, typeAware: config.options?.typeAware ?? false});
        modules.push({name: 'typescript', config: preset});
        presets.push(preset);
    }

    if (options.react) {
        const reactOptions = toOptions(options.react);
        modules.push({name: 'react', config: createReactConfig({...reactOptions, rules: undefined})});
        presets.push(createReactConfig(reactOptions));
    }

    if (options.vitest) {
        // This fragment only contributes scoped plugins, not global defaults.
        const preset = {plugins: [], ...createVitestConfig(toOptions(options.vitest))};
        modules.push({name: 'vitest', config: preset});
        presets.push(preset);
    }

    validateRules(modules, configs, collectModuleRules(options));

    config.extends = [...presets, ...(config.extends ?? [])];
    validatePlugins(config, modules);
    return config;
}

export default configure;
