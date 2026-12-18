# shabah · شبه

**Arabic name matching across scripts.** Saudi/Gulf data is full of the
same person written three ways — محمد / Mohammed / Muhammad,
عبد الرحمن / Abdulrahman / Abd al-Rahman, الشهري / Alshehri / Al-Shehri.
Generic fuzzy matching fails both ways: it misses those, and it happily
merges محمد with محمود (same consonant skeleton, different people).

shabah combines a curated dictionary of 140+ common Saudi/Gulf given and
family names with their usual Latin spellings, Arabic normalization,
script-independent consonant skeletons, and an **explainable** score —
so a human reviews only the genuinely uncertain pairs. Zero
dependencies, ESM + CJS, TypeScript types, CLI.

## Install

```sh
npm install shabah
```

## Usage

```js
import { matchNames, dedupeNames, canonicalName } from 'shabah';

for (const [a, b] of [
  ['محمد الشهري', 'Mohammed Alshehri'],
  ['عبد الرحمن القحطاني', 'Abd al-Rahman Alqahtani'],
  ['محمد', 'Mahmoud'],
  ['سارة العتيبي', 'Sarah Alotaibi'],
]) {
  const r = matchNames(a, b);
  console.log(`${a}  vs  ${b}  ->  ${r.verdict} (${r.score})`);
}
console.log('canonical:', canonicalName('Mohammad Al-Shehri'));
console.log('dedupe:', JSON.stringify(dedupeNames(
  ['محمد الشهري', 'Mohammed Alshehri', 'محمود الشهري', 'سارة', 'Sarah']), null, 1));
```

Output (actually run):

```
محمد الشهري  vs  Mohammed Alshehri  ->  match (1)
عبد الرحمن القحطاني  vs  Abd al-Rahman Alqahtani  ->  match (1)
محمد  vs  Mahmoud  ->  no (0.05)
سارة العتيبي  vs  Sarah Alotaibi  ->  match (1)
canonical: محمد الشهري
dedupe: [
 {
  "indices": [0, 1],
  "names": ["محمد الشهري", "Mohammed Alshehri"]
 },
 {
  "indices": [3, 4],
  "names": ["سارة", "Sarah"]
 }
]
```

## CLI

```sh
npx shabah match "محمد الشهري" "Mohammed Alshehri"
npx shabah dedupe names.txt              # add --threshold 0.8 to be looser
npx shabah search "محمد الشهري" names.txt   # ranked matches; exit 1 if none
npx shabah match "M. Alshehri" "Mohammed Alshehri" --json
```

## API

- `matchNames(a, b)` → `{ score, verdict: 'match'|'close'|'no', reasons }`
- `nameSimilarity(a, b)` → 0..1
- `canonicalName(name)` — known tokens become their Arabic canonical form
- `consonantSkeleton(token)` — script-independent skeleton (`Mohammed` and
  محمد both → `mhmd`)
- `dedupeNames(names, { threshold })` — groups of likely duplicates (O(n²): thousands
  of names are fine, millions are not — block by e.g. phone/DOB first)
- `findMatches(query, candidates, { threshold = 0.65, limit, key })` — candidates
  ranked best-first as `{ index, name, score, verdict, reasons }`; `key` is a
  property name or function when candidates are objects
- `KNOWN_NAMES` — the dictionary's canonical names

## How it decides

1. Normalize: harakat/tatweel stripped, alef/hamza/ة/ى folded, عبد + الX
   merged, standalone ال/al dropped.
2. Dictionary: if both tokens are known names, same canonical = match,
   different canonical = **no** (this is what keeps محمد ≠ محمود and
   عمر ≠ عمرو apart).
3. `bin / ibn / بن` particles are ignored. Initials (`M.`) match the first
   letter and are only ever `close`. If one name just lacks middle names
   (every token of the shorter, 2+ tokens, is in the longer) it is `close`
   with a reason, never an automatic `match`.
4. Unknown names fall back to consonant skeletons and edit distance,
   capped below certainty because Arabic spelling is ambiguous.

## Honest limits

It matches **names only** — same name is not proof of same person.
Combine with date of birth, phone or ID for real entity resolution.
The dictionary covers common Saudi/Gulf names; rarer names rely on the
skeleton fallback and land in `close` for human review.

## License

MIT © Mohammed Alshehri (6afe)
