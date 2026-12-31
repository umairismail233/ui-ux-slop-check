#!/usr/bin/env node
// npx -y github:umairismail233/ui-ux-slop-check ui <page> [options]   how it looks (ui-check)
// npx -y github:umairismail233/ui-ux-slop-check ux <page> [options]   how it reads (ux-check)
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [which, ...rest] = process.argv.slice(2);
const script = { ui: 'plugins/ui-check/skills/ui-check/scripts/measure.mjs', ux: 'plugins/ux-check/skills/ux-check/scripts/walk.mjs' }[which];
if (!script) {
  console.error('Usage: ui-ux-slop-check ui|ux <url or .html file> [--strict]');
  process.exit(2);
}
process.exit(spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...rest], { stdio: 'inherit' }).status ?? 2);
