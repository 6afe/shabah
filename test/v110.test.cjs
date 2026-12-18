'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const s = require('../src/index.cjs');

test('Arabic ال article is ignored in unknown names (الدخيل = Aldakheel)', () => {
  assert.ok(s.matchNames('الدخيل', 'Dakheel').score >= 0.8);
  assert.ok(s.matchNames('الدخيل', 'Al-Dakheel').score >= 0.8);
  assert.equal(s.consonantSkeleton('الله'), 'lh'); // not stripped to nothing
});

test('ق matches Latin q/k and never collides with digraphs', () => {
  assert.equal(s.consonantSkeleton('قاسم'), s.consonantSkeleton('Qasim'));
  assert.equal(s.consonantSkeleton('Qasim'), s.consonantSkeleton('Kasim'));
  // ك+ه is not "kh" (خ)
  assert.notEqual(s.consonantSkeleton('بكه'), s.consonantSkeleton('بخ'));
});

test('long-vowel و/ي and trailing h do not break unknown-name matching', () => {
  assert.ok(s.matchNames('رويدان', 'Rudan').score >= 0.65);
  assert.ok(s.matchNames('بشيرا', 'Bashirah').score >= 0.65);
});

test('bin/ibn/بن particles are ignored', () => {
  assert.equal(s.matchNames('محمد بن سلمان', 'Mohammed Salman').verdict, 'match');
  assert.equal(s.matchNames('Salman bin Abdulaziz', 'سلمان بن عبدالعزيز').verdict, 'match');
  assert.equal(s.matchNames('Fahad ibn Saud', 'فهد سعود').verdict, 'match');
});

test('missing middle names give "close" for review, never auto-match', () => {
  const r = s.matchNames('محمد الشهري', 'Mohammed bin Salman Alshehri');
  assert.equal(r.verdict, 'close');
  assert.match(r.reasons.join(' '), /extra tokens/);
  // a single first name is too weak to be "close"
  assert.equal(s.matchNames('Mohammed', 'Mohammed Ali').verdict, 'no');
  // a different last name must not be rescued
  assert.equal(s.matchNames('محمد الشهري', 'Mohammed Salman Alqahtani').verdict, 'no');
});

test('initials match the first letter only, as "close"', () => {
  const r = s.matchNames('M. Alshehri', 'Mohammed Alshehri');
  assert.equal(r.verdict, 'close');
  assert.equal(s.matchNames('م. الشهري', 'Mohammed Alshehri').verdict, 'close');
  assert.equal(s.matchNames('K. Alshehri', 'Mohammed Alshehri').verdict, 'no');
  assert.equal(s.matchNames('A. Alshehri', 'Ahmed Alshehri').verdict, 'close');
  assert.equal(s.matchNames('A. Alshehri', 'Omar Alshehri').verdict, 'no');
});

test('kunya abu/umm and expanded dictionary', () => {
  assert.equal(s.matchNames('أبو بكر', 'Abu Bakr').verdict, 'match');
  assert.equal(s.matchNames('هيفاء', 'Haifa').verdict, 'match');
  assert.equal(s.matchNames('رياض الراجحي', 'Riyadh Alrajhi').verdict, 'match');
  assert.equal(s.matchNames('الزامل', 'Alzamil').verdict, 'match');
  assert.equal(s.matchNames('فواز', 'Fahad').verdict, 'no');
  assert.ok(s.KNOWN_NAMES.includes('الراجحي'));
  assert.equal(new Set(s.KNOWN_NAMES).size, s.KNOWN_NAMES.length);
});

test('findMatches ranks candidates and respects threshold/limit/key', () => {
  const people = [
    'محمود الشهري', 'Mohammed Alshehri', 'سارة العتيبي', 'محمد الشهري', 'M. Alshehri',
  ];
  const r = s.findMatches('Mohammad Al-Shehri', people);
  assert.deepEqual(r.map((m) => m.index), [1, 3, 4]);
  assert.equal(r[0].verdict, 'match');
  assert.equal(r[2].verdict, 'close');
  assert.equal(s.findMatches('Mohammad Al-Shehri', people, { limit: 1 }).length, 1);
  assert.deepEqual(s.findMatches('Mohammad Al-Shehri', people, { threshold: 0.9 }).map((m) => m.index), [1, 3]);
  const rows = [{ id: 7, name: 'سارة العتيبي' }, { id: 8, name: null }, { id: 9, name: 'خالد' }];
  const byKey = s.findMatches('Sarah Alotaibi', rows, { key: 'name' });
  assert.equal(byKey.length, 1);
  assert.equal(byKey[0].index, 0);
  assert.equal(s.findMatches('Sarah Alotaibi', rows, { key: (r) => r.name })[0].name, 'سارة العتيبي');
  assert.deepEqual(s.findMatches('x', []), []);
});

test('dedupeNames still keeps middle-name variants out of auto groups', () => {
  const g = s.dedupeNames(['محمد الشهري', 'Mohammed bin Salman Alshehri', 'Mohammed Alshehri']);
  assert.equal(g.length, 1);
  assert.deepEqual(g[0].indices, [0, 2]);
});

test('CLI: search, --json, --threshold, CRLF files', () => {
  const bin = path.join(__dirname, '..', 'bin', 'shabah.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shabah-'));
  const file = path.join(dir, 'names.txt');
  fs.writeFileSync(file, 'محمود الشهري\r\nMohammed Alshehri\r\nسارة\r\nM. Alshehri\r\n');
  const out = execFileSync(process.execPath, [bin, 'search', 'محمد الشهري', file], { encoding: 'utf8' });
  assert.match(out, /MATCH \(1\)  Mohammed Alshehri/);
  assert.match(out, /CLOSE .*M\. Alshehri/);
  assert.ok(!/محمود/.test(out));
  const strict = JSON.parse(execFileSync(process.execPath, [bin, 'search', 'محمد الشهري', file, '--json', '--threshold', '0.9'], { encoding: 'utf8' }));
  assert.deepEqual(strict.map((m) => m.name), ['Mohammed Alshehri']);
  const none = spawnSync(process.execPath, [bin, 'search', 'Zzz', file], { encoding: 'utf8' });
  assert.equal(none.status, 1);
  const m = JSON.parse(execFileSync(process.execPath, [bin, 'match', 'محمد', 'Muhammad', '--json'], { encoding: 'utf8' }));
  assert.equal(m.verdict, 'match');
  const d = JSON.parse(execFileSync(process.execPath, [bin, 'dedupe', file, '--json'], { encoding: 'utf8' }));
  assert.deepEqual(d, []); // M. Alshehri is only "close", below the 0.9 grouping cutoff
  const loose = JSON.parse(execFileSync(process.execPath, [bin, 'dedupe', file, '--json', '--threshold', '0.8'], { encoding: 'utf8' }));
  assert.ok(loose[0].indices.includes(1) && loose[0].indices.includes(3));
  const bad = spawnSync(process.execPath, [bin, 'dedupe', file, '--threshold', 'abc'], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /threshold/);
});

test('ESM exports findMatches', async () => {
  const esm = await import('../src/index.mjs');
  assert.equal(esm.findMatches, s.findMatches);
});
