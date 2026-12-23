import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import test from 'node:test';
import defaultConfigure, {configure, merge} from '../oxlint/index.js';

const require = createRequire(import.meta.url);

test('default export aliases configure', () => {
    assert.equal(defaultConfigure, configure);
});

test('configure enables base and import by default and keeps optional modules off', () => {
    const config = configure();

    assert.deepEqual(config.plugins, []);
    assert.equal(config.env, undefined);
    assert.deepEqual(config.options, {reportUnusedDisableDirectives: 'error'});
    assert.equal(config.extends?.length, 2);
});

test('configure sets node and browser environments, with react enabling browser by default', () => {
    const nodeOnly = configure({node: true});
    assert.deepEqual(nodeOnly.env, {node: true});

    const reactDefault = configure({react: true});
    assert.deepEqual(reactDefault.env, {browser: true});

    const reactNodeOnly = configure({node: true, browser: false, react: true});
    assert.deepEqual(reactNodeOnly.env, {node: true});
});

test('configure supports typescript typeAware and typeCheck options', () => {
    const tsDefault = configure({typescript: true});
    assert.equal(tsDefault.options?.typeAware, true);
    assert.equal(tsDefault.options?.typeCheck, undefined);

    const tsNoTypeAware = configure({typescript: {typeAware: false}});
    assert.equal(tsNoTypeAware.options?.typeAware, false);

    const tsTypeCheck = configure({typescript: {typeCheck: true}});
    assert.equal(tsTypeCheck.options?.typeAware, true);
    assert.equal(tsTypeCheck.options?.typeCheck, true);
});

test('configure supports react compiler diagnostics toggle', () => {
    const off = configure({react: true});
    const reactOff = off.extends?.find(preset => preset.plugins?.includes('react'));
    assert.equal(reactOff?.rules?.['react/invariant'], 'off');

    const on = configure({react: {compiler: true}});
    const reactOn = on.extends?.find(preset => preset.plugins?.includes('react'));
    assert.equal(reactOn?.rules?.['react/invariant'], 'error');
});

test('configure supports vitest scope and globals', () => {
    const withGlobals = configure({vitest: {globals: true, files: ['**/*.spec.ts']}});
    const vitestPreset = withGlobals.extends?.find(preset =>
        preset.overrides?.some(override => override.plugins?.includes('vitest'))
    );
    assert.deepEqual(vitestPreset?.overrides?.[0]?.files, ['**/*.spec.ts']);
    assert.deepEqual(vitestPreset?.overrides?.[0]?.env, {vitest: true});

    const empty = configure({vitest: {files: []}});
    const emptyVitest = empty.extends?.find(preset =>
        preset.overrides?.some(override => override.plugins?.includes('vitest'))
    );
    assert.equal(emptyVitest, undefined);
});

test('merge merges maps, canonicalizes rule names, appends lists, and deduplicates plugins', () => {
    const first = {
        env: {node: true},
        rules: {'@typescript-eslint/no-explicit-any': 'error', 'eslint/no-console': 'warn'},
        ignorePatterns: ['dist/**'],
        plugins: ['eslint', 'typescript'],
    };
    const second = {
        env: {browser: true},
        rules: {'typescript/no-explicit-any': 'off', 'no-console': 'off'},
        ignorePatterns: ['!dist/keep.js'],
        plugins: ['typescript', 'react'],
    };

    const merged = merge(first, second);

    assert.deepEqual(merged.env, {node: true, browser: true});
    assert.deepEqual(merged.rules, {'typescript/no-explicit-any': 'off', 'no-console': 'off'});
    assert.deepEqual(merged.ignorePatterns, ['dist/**', '!dist/keep.js']);
    assert.deepEqual(merged.plugins, ['eslint', 'typescript', 'react']);
    assert.deepEqual(first.ignorePatterns, ['dist/**']);
});

test('configure validates unknown options, rule names, scoped placement, and unloaded plugins', () => {
    assert.throws(() => configure({rules: {}}), /Unknown configure option "rules"/);
    assert.throws(() => configure({typescript: true}, {rules: {'no-floating-promises': 'off'}}), /Plugin rules need/);
    assert.throws(
        () => configure({typescript: true}, {rules: {'typescript/no-floating-promises': 'off'}}),
        /only applies to files selected by the typescript module/
    );
    assert.throws(
        () => configure({}, {rules: {'react/jsx-key': 'error'}}),
        /needs the react module, which is not enabled/
    );
});

test('configure allows core rules at root when typescript is enabled', () => {
    const config = configure(
        {typescript: true},
        {
            rules: {
                'no-unused-vars': 'error',
                'no-redeclare': 'error',
                'no-use-before-define': 'error',
            },
        }
    );

    assert.equal(config.rules?.['no-unused-vars'], 'error');
});

test('configure rejects unloaded react rules at root even when vitest disables them in tests', () => {
    assert.throws(
        () => configure({vitest: true}, {rules: {'react/display-name': 'error'}}),
        /needs the react module, which is not enabled/
    );
});

test('configure rejects unloaded plugin rules in an override even when a later override disables them', () => {
    assert.throws(
        () =>
            configure(
                {},
                {
                    overrides: [
                        {files: ['**/*.jsx'], rules: {'react/jsx-key': 'error'}},
                        {files: ['**/*.test.jsx'], rules: {'react/jsx-key': 'off'}},
                    ],
                }
            ),
        /needs the react module, which is not enabled/
    );
});

test('vitest custom rules do not bypass typescript scoped rule placement checks', () => {
    assert.throws(
        () =>
            configure(
                {
                    typescript: true,
                    vitest: {
                        rules: {'typescript/no-floating-promises': 'off'},
                    },
                },
                {
                    rules: {'typescript/no-floating-promises': 'off'},
                }
            ),
        /only applies to files selected by the typescript module/
    );
});

test('repeated configure calls do not share nested rule option references', () => {
    const first = configure({typescript: true});
    const second = configure({typescript: true});

    const firstBase = first.extends[0];
    const secondBase = second.extends[0];
    firstBase.rules['no-console'][1].allow.push('log');
    assert.deepEqual(secondBase.rules['no-console'], ['error', {allow: ['error', 'warn', 'info']}]);

    const firstTs = first.extends.find(preset => preset.plugins.includes('typescript'));
    const secondTs = second.extends.find(preset => preset.plugins.includes('typescript'));
    firstTs.rules['typescript/array-type'][1].default = 'generic';
    assert.deepEqual(secondTs.rules['typescript/array-type'], [
        'error',
        {default: 'array-simple', readonly: 'array-simple'},
    ]);
});

test('all preset rules exist in the installed oxlint schema', () => {
    const schemaPath = join(dirname(require.resolve('oxlint/package.json')), 'configuration_schema.json');
    const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
    const knownRules = new Set(Object.keys(schema.definitions.DummyRuleMap.properties));

    const config = configure({
        node: true,
        browser: true,
        import: true,
        typescript: true,
        react: {compiler: true},
        vitest: true,
    });

    const allRules = new Set();
    const collect = fragment => {
        for (const rule of Object.keys(fragment.rules ?? {})) {
            allRules.add(rule);
        }
        for (const override of fragment.overrides ?? []) {
            for (const rule of Object.keys(override.rules ?? {})) {
                allRules.add(rule);
            }
        }
        for (const parent of fragment.extends ?? []) {
            collect(parent);
        }
    };
    collect(config);

    const unknown = [...allRules].filter(rule => !knownRules.has(rule));
    assert.deepEqual(unknown, []);
});

test('generated oxlint config runs cleanly through real oxlint CLI', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oxlint-config-test-'));
    try {
        const configPath = resolve('oxlint/index.js');
        writeFileSync(
            join(dir, 'oxlint.config.ts'),
            `import {configure} from ${JSON.stringify(configPath)};\nexport default configure({node: true, typescript: {typeAware: false}});\n`
        );
        writeFileSync(join(dir, 'ok.ts'), 'export const value = 1;\n');
        writeFileSync(join(dir, 'bad.ts'), 'export const unused = 1;\nconsole.log(unused);\n');

        const oxlintBin = resolve('node_modules/.bin/oxlint');
        execFileSync(oxlintBin, ['--config', join(dir, 'oxlint.config.ts'), join(dir, 'ok.ts')], {
            cwd: dir,
            stdio: 'pipe',
        });

        assert.throws(() => {
            execFileSync(oxlintBin, ['--config', join(dir, 'oxlint.config.ts'), join(dir, 'bad.ts')], {
                cwd: dir,
                stdio: 'pipe',
            });
        });
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
});
