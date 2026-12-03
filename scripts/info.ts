// Runs `bland-ui info` (scripts/info/core.ts): `npx bland-ui info [dir] [--json]`.
import { resolve } from 'node:path';

import { format, inspect } from './info/core';

const args = process.argv.slice(2);
const json = args.includes('--json');
const dir = resolve(args.find((a) => !a.startsWith('-')) ?? '.');
const info = inspect(dir);
console.log(json ? JSON.stringify(info, null, 2) : format(info));
process.exitCode = info.problems.length ? 1 : 0;
