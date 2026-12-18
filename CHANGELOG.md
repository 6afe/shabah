# Changelog

## 1.1.0

(1.0.0 was never published to npm, so 1.1.0 is the first public version.)

### Fixed
- Arabic `ال` article is now ignored in consonant skeletons, so unknown family names
  match across scripts (الدخيل = Al-Dakheel; before: "no").
- `ق` and Latin `q`/`k` now share one skeleton symbol (قاسم = Qasim), and Arabic
  letter pairs such as ك+ه can no longer be misread as the digraph `kh`.
- Fallback also compares a looser skeleton that ignores medial و/ي (long vowels)
  and a final h (ة ending), score 0.8 — e.g. رويدان ~ Rudan.
- Dictionary: `هياء` was a typo for هيفاء (Haifa); removed duplicate entries.

### Added
- `findMatches(query, candidates, { threshold, limit, key })` — ranked search.
- Particles `bin / ibn / bint / بن / ابن / بنت` are ignored when matching.
- Missing middle names: when every token of the shorter name (2+ tokens) is in the
  longer one the verdict is `close` (0.6–0.89, with a reason), never `match`.
- Initials (`M. Alshehri`, `م. الشهري`) match the first letter → `close`.
- `.` splits tokens (`M.Alshehri`); kunya `ابو/abu`, `ام/umm`; ~35 more given and
  family names.
- CLI: `shabah search "<name>" file`, `--json`, `--threshold`; CRLF name files.
- `dedupeNames` is faster (names tokenized once, token-pair scores cached).
  It is still O(n²): fine for thousands of names, not millions.

### Behaviour change
- Names with a middle name missing, or with particles, score differently than in
  1.0.0 (see above). Exact-known-name behaviour is unchanged.

## 1.0.0

- Initial release.
