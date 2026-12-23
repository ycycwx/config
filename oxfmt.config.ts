import {configure} from './oxfmt/index.js';

export default configure({
    ignorePatterns: ['.claude/**', 'eslint/**', 'oxfmt/**', 'oxlint/**', 'CHANGELOG.md', 'pnpm-lock.yaml'],
});
