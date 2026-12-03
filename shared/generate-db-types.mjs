// Regenerates shared/database.types.d.ts from the local Supabase database.
// Run after changing a migration:  npm run db:types   (from backend/)
// Requires the local stack:        npx supabase start
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const target = fileURLToPath(new URL('./database.types.d.ts', import.meta.url));

const generated = execSync('npx --yes supabase@2 gen types typescript --local', {
  cwd: repoRoot,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit']
});

// Keep the file type-only: drop the runtime `Constants` export so it can live
// in a .d.ts that both apps import without bundling code from outside their folders.
const cut = generated.indexOf('export const Constants');
const types = (cut === -1 ? generated : generated.slice(0, cut)).trim();

writeFileSync(
  target,
  `// Generated from the Supabase schema by shared/generate-db-types.mjs. Do not edit by hand.\n\n${types}\n`
);

execSync(`npx --yes prettier@3 --log-level warn --write "${target}"`, { stdio: 'inherit' });
console.log(`Wrote ${target}`);
