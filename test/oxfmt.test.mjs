import assert from 'node:assert/strict';
import test from 'node:test';
import {format} from 'oxfmt';
import defaultConfigure, {configure, merge} from '../oxfmt/index.js';

test('default export aliases configure', () => {
    assert.equal(defaultConfigure, configure);
});

test('configure returns default preset aligned with repository style', () => {
    const config = configure();

    assert.equal(config.printWidth, 120);
    assert.equal(config.tabWidth, 4);
    assert.equal(config.semi, true);
    assert.equal(config.singleQuote, true);
    assert.equal(config.trailingComma, 'es5');
    assert.equal(config.arrowParens, 'avoid');
    assert.equal(config.bracketSpacing, false);
    assert.equal(config.endOfLine, 'lf');
    assert.equal(config.sortPackageJson, true);
    assert.deepEqual(config.jsdoc, {
        capitalizeDescriptions: false,
        commentLineStrategy: 'multiline',
    });
    assert.equal(typeof config.sortImports, 'object');
    assert.equal(config.sortImports.newlinesBetween, false);
    assert.equal(config.sortImports.sortSideEffects, false);
});

test('merge merges feature option objects by property and ignores undefined values', () => {
    const config = configure({
        semi: undefined,
        sortImports: {
            newlinesBetween: true,
            ignoreCase: undefined,
        },
        jsdoc: {
            preferCodeFences: true,
        },
    });

    assert.equal(config.semi, true);
    assert.equal(config.sortImports.newlinesBetween, true);
    assert.equal(config.sortImports.ignoreCase, true);
    assert.equal(config.sortImports.sortSideEffects, false);
    assert.deepEqual(config.jsdoc, {
        capitalizeDescriptions: false,
        commentLineStrategy: 'multiline',
        preferCodeFences: true,
    });
});

test('merge replaces feature objects with booleans and vice versa', () => {
    const disabled = configure({
        sortImports: false,
        jsdoc: false,
        sortPackageJson: {sortScripts: true},
    });

    assert.equal(disabled.sortImports, false);
    assert.equal(disabled.jsdoc, false);
    assert.deepEqual(disabled.sortPackageJson, {sortScripts: true});
});

test('merge appends ordered root lists without mutating inputs', () => {
    const first = {
        ignorePatterns: ['dist/**'],
        overrides: [{files: ['*.md'], options: {tabWidth: 2}}],
        associations: [{files: ['*.wxml'], language: 'html'}],
    };
    const second = {
        ignorePatterns: ['!dist/keep.js'],
        overrides: [{files: ['*.json'], options: {tabWidth: 2}}],
        associations: [{files: ['*.wxss'], language: 'css'}],
    };

    const merged = merge(first, second);

    assert.deepEqual(merged.ignorePatterns, ['dist/**', '!dist/keep.js']);
    assert.deepEqual(merged.overrides, [
        {files: ['*.md'], options: {tabWidth: 2}},
        {files: ['*.json'], options: {tabWidth: 2}},
    ]);
    assert.deepEqual(merged.associations, [
        {files: ['*.wxml'], language: 'html'},
        {files: ['*.wxss'], language: 'css'},
    ]);
    assert.deepEqual(first.ignorePatterns, ['dist/**']);
    assert.deepEqual(second.ignorePatterns, ['!dist/keep.js']);
});

test('merge preserves unknown upstream fields', () => {
    const merged = merge({futureOption: 'a'}, {futureOption: 'b', anotherOption: 1});

    assert.equal(merged.futureOption, 'b');
    assert.equal(merged.anotherOption, 1);
});

test('generated oxfmt config formats code through real oxfmt API', async () => {
    const result = await format(
        'sample.ts',
        'import type {B} from "./b"\nimport {a} from "node:fs"\nconst fn=(x:number)=>{return {a,x}}\n',
        configure()
    );

    assert.deepEqual(result.errors, []);
    assert.equal(
        result.code,
        "import {a} from 'node:fs';\nimport type {B} from './b';\nconst fn = (x: number) => {\n    return {a, x};\n};\n"
    );
});
