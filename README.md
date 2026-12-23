# Config

Shared configuration for ESLint, Oxlint, Oxfmt, and TypeScript.

Installing `@yotsubacy/config` also installs the plugins for its ESLint preset. Your package manager may install ESLint to satisfy their peer dependencies. The Oxlint and Oxfmt presets do not load ESLint or its plugins at runtime.

## ESLint

### TypeScript

```js
// filename: eslint.config.js
import path from 'node:path';
import config from '@yotsubacy/config/eslint';

export default config('typescript', {
    languageOptions: {
        parserOptions: {
            projectService: {
                allowDefaultProject: ['*.{js,mjs,cjs}'],
            },
            tsconfigRootDir: import.meta.dirname,
        },
    },
    settings: {
        'import/resolver': {
            typescript: {
                project: import.meta.dirname,
            },
        },
    },
});
```

### Node

```js
// filename: eslint.config.js
import config from '@yotsubacy/config/eslint';

export default config('node');
```

### Multi presets support

```js
// filename: eslint.config.js
import path from 'node:path';
import config from '@yotsubacy/config/eslint';

export default config(['browser', 'react', 'typescript'], {
    languageOptions: {
        parserOptions: {
            projectService: {
                allowDefaultProject: ['*.{js,mjs,cjs}'],
            },
            tsconfigRootDir: import.meta.dirname,
        },
    },
    settings: {
        'import/resolver': {
            typescript: {
                project: import.meta.dirname,
            },
        },
    },
});
```

## Oxlint

### Basic usage

```ts
// filename: oxlint.config.ts
import {configure} from '@yotsubacy/config/oxlint';

export default configure(
    {
        node: true,
        typescript: true,
    },
    {
        ignorePatterns: ['dist/**'],
    }
);
```

### React + TypeScript + Vitest

```ts
// filename: oxlint.config.ts
import {configure} from '@yotsubacy/config/oxlint';

export default configure({
    typescript: true,
    react: true,
    vitest: true,
});
```

### Type-aware linting (`tsrs` / `oxlint-tsgolint`)

`typescript: true` enables `typeAware: true` by default. Install `tsrs` (recommended) or `oxlint-tsgolint` in your project, or pass `typescript: {typeAware: false}` for syntax-only checks.

### Rule coverage

The Oxlint preset uses native rules and omits `camelcase`, `typescript/naming-convention`, and `typescript/member-ordering`. Use `@yotsubacy/config/oxfmt` for formatting and import sorting.

## Oxfmt

### Default preset

```ts
// filename: oxfmt.config.ts
import {configure} from '@yotsubacy/config/oxfmt';

export default configure();
```

### Customize preset

```ts
// filename: oxfmt.config.ts
import {configure} from '@yotsubacy/config/oxfmt';

export default configure({
    ignorePatterns: ['dist/**'],
    sortImports: {
        internalPattern: ['^@/.*'],
    },
});
```

### Merge configs without preset

```ts
// filename: oxfmt.config.ts
import {merge} from '@yotsubacy/config/oxfmt';

export default merge({printWidth: 100}, {ignorePatterns: ['dist/**']});
```

## TypeScript

```json
{
    "extends": "@yotsubacy/config/typescript.json"
}
```
