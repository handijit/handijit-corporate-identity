import { parseArgs } from 'node:util';

import { buildPrograms } from './assets/program.ts';
import { ROOT } from './config.ts';
import { programs, type ProgramInput } from './programs.ts';
import { writtenFiles } from './render.ts';
import type { SymbolName } from './symbols.ts';

// One program's logo set: npm run program -- "Oto Servis Takip Programı" [--simge fire]
// Without a name, every registered program (src/programs.ts) is regenerated.
const { positionals, values } = parseArgs({ allowPositionals: true, options: { simge: { type: 'string' } } });
const name = positionals.join(' ').trim();
const inputs: ProgramInput[] = name ? [{ name, symbol: values.simge as SymbolName | undefined }] : programs;
for (const p of await buildPrograms(inputs, programs)) {
  console.info(`  ${p.name} → ${p.letters}${p.symbol ? ` + ${p.symbol}` : ''} · "${p.displayName}" · 08-program/${p.slug}`);
}
if (name && !programs.some(p => p.name === name)) console.info('  Not in src/programs.ts yet: add it there so later collisions are checked against it.');
console.info(`${writtenFiles().length} files written to ${ROOT}`);
