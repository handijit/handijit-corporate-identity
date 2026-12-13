import { symbols, type SymbolName } from './symbols.ts';

// Program names and logos (program-docs ORTAK.md §15, PLAN.md D24–D31). A program gives only its full name and, when
// its letters collide with another program's, a sector symbol; everything else is derived here.

/**
 * Generic words: dropped from the letters and from the display name (D27). The owner's examples; the exact list is
 * still awaiting approval (D27 says it is presented when the template is written).
 */
export const GENERIC_WORDS = ['Takip', 'Programı', 'Yazılımı', 'Sistemi', 'CRM'];

/** Connectors: kept in the display name but never give a letter ("Tadilat ve Dekorasyon" → TD). [yeni, onay bekliyor] */
export const CONNECTORS = ['ve', 'ile'];

/** The registered programs; `npm run uret` and `npm run program` (without a name) regenerate all of them. */
export const programs: ProgramInput[] = [
  { name: 'Oto Servis Takip Programı' },
  // Kombi and Klima are both KS: same letters, told apart by the sector symbol (D31).
  { name: 'Kombi Servis Takip Programı', symbol: 'fire' },
  { name: 'Klima Servis Takip Programı', symbol: 'snow' },
];

export type ProgramInput = { name: string; symbol?: SymbolName };

export type Program = {
  /** Full name as written in program-docs, e.g. "Oto Servis Takip Programı". */
  name: string;
  /** ASCII slug of the full name (package and folder name, Electron rule), e.g. "oto-servis-takip-programi". */
  slug: string;
  /** Name without the generic words, e.g. "Oto Servis". */
  short: string;
  /** "Han Dijit" + short name (D28). */
  displayName: string;
  /** Initials of the non-generic words, e.g. "OS". */
  letters: string;
  symbol?: SymbolName;
};

const lower = (word: string) => word.toLocaleLowerCase('tr-TR');
const generic = new Set(GENERIC_WORDS.map(lower));
const connectors = new Set(CONNECTORS.map(lower));
const ASCII: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

export function slugify(text: string): string {
  return lower(text)
    .replace(/[çğıöşüâîû]/g, char => ASCII[char]!)
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function program({ name, symbol }: ProgramInput): Program {
  const words = name.trim().split(/\s+/u);
  let kept = words.filter(word => !generic.has(lower(word)));
  let letters = kept
    .filter(word => !connectors.has(lower(word)))
    .map(word => [...word][0]!.toLocaleUpperCase('tr-TR'))
    .join('');
  // A name made only of generic words ("CRM Yazılımı") keeps its abbreviations as the letters ("CRM"). [yeni, onay bekliyor]
  if (!letters) {
    kept = words.filter(word => /^\p{Lu}{2,}$/u.test(word));
    letters = kept.join('');
  }
  if (!letters) throw new Error(`"${name}": no letters left after dropping the generic words`);
  if (symbol && !(symbol in symbols)) throw new Error(`"${name}": unknown symbol "${symbol}" (known: ${Object.keys(symbols).join(', ')})`);
  const short = kept.join(' ');
  return { name, slug: slugify(name), short, displayName: `Han Dijit ${short}`, letters, symbol };
}

/**
 * D31: programs whose letters collide keep the letters and differ by their sector symbol, so every program of a
 * colliding group needs a symbol of its own.
 */
export function checkCollisions(list: Program[]): void {
  const groups = Map.groupBy(list, item => item.letters);
  for (const [letters, group] of groups) {
    if (group.length < 2) continue;
    const missing = group.filter(item => !item.symbol).map(item => item.name);
    if (missing.length) throw new Error(`${letters} is shared by ${group.map(item => item.name).join(', ')}; give a sector symbol to: ${missing.join(', ')}`);
    const used = Map.groupBy(group, item => item.symbol!);
    for (const [symbol, same] of used) {
      if (same.length > 1) throw new Error(`${letters}: ${same.map(item => item.name).join(' and ')} both use the symbol "${symbol}"`);
    }
  }
}
