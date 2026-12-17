'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const s = require('../src/index.cjs');

test('same person across scripts matches', () => {
  const pairs = [
    ['محمد', 'Mohammed'],
    ['محمد', 'Muhammad'],
    ['Mohamed', 'Muhammad'],
    ['أحمد', 'Ahmed'],
    ['احمد', 'Ahmad'],
    ['عبد الرحمن', 'Abdulrahman'],
    ['عبدالرحمن', 'Abd al-Rahman'],
    ['عبد الله', 'Abdullah'],
    ['خالد العتيبي', 'Khaled Alotaibi'],
    ['محمد الشهري', 'Mohammed Alshehri'],
    ['محمد الشهري', 'Mohammad Al-Shehri'],
    ['سارة', 'Sarah'],
    ['فاطمه', 'Fatima'],
    ['يوسف', 'Youssef'],
    ['حسين', 'Hussein'],
    ['نورة القحطاني', 'Noura Alqahtani'],
    ['مُحَمَّد', 'Mohammed'], // with harakat
    ['عبدالعزيز', 'Abdelaziz'],
  ];
  for (const [a, b] of pairs) {
    const r = s.matchNames(a, b);
    assert.equal(r.verdict, 'match', `${a} vs ${b}: ${r.score} ${r.reasons.join('; ')}`);
  }
});

test('different people do not match, even with same skeleton', () => {
  const pairs = [
    ['محمد', 'Mahmoud'], // same skeleton mhmd, different person
    ['محمد', 'محمود'],
    ['Ahmed', 'محمد'],
    ['خالد', 'Khalil'.replace('Khalil', 'Faisal')],
    ['سارة', 'Maryam'],
    ['عمر', 'Amr'], // عمر vs عمرو: different known names
    ['حسن', 'Hussein'],
  ];
  for (const [a, b] of pairs) {
    const r = s.matchNames(a, b);
    assert.equal(r.verdict, 'no', `${a} vs ${b}: ${r.score}`);
  }
});

test('reasons explain the decision', () => {
  const r = s.matchNames('محمد', 'Mahmoud');
  assert.match(r.reasons.join(' '), /different known names/);
  const r2 = s.matchNames('Mohammed', 'محمد');
  assert.match(r2.reasons.join(' '), /known name محمد/);
});

test('unknown names fall back to skeleton matching', () => {
  // Not in dictionary: cross-script skeleton should still get close.
  const r = s.matchNames('برهان', 'Burhan');
  assert.ok(r.score >= 0.65, `score ${r.score}`);
  assert.equal(s.consonantSkeleton('Mohammed'), 'mhmd');
  assert.equal(s.consonantSkeleton('محمد'), 'mhmd');
  assert.equal(s.consonantSkeleton('خالد'), s.consonantSkeleton('Khaled'));
});

test('canonicalName unifies variants', () => {
  assert.equal(s.canonicalName('Mohammed Alshehri'), 'محمد الشهري');
  assert.equal(s.canonicalName('Abd al-Rahman'), 'عبدالرحمن');
  assert.equal(s.canonicalName('محمد الشهري'), 'محمد الشهري');
});

test('partial names score lower than full matches', () => {
  const full = s.nameSimilarity('محمد خالد الشهري', 'Mohammed Khaled Alshehri');
  const partial = s.nameSimilarity('محمد الشهري', 'Mohammed Khaled Alshehri');
  assert.equal(full, 1);
  assert.ok(partial < full && partial >= 0.65);
});

test('dedupeNames groups variants, keeps distinct people apart', () => {
  const names = [
    'محمد الشهري', 'Mohammed Alshehri', 'محمود الشهري',
    'سارة العتيبي', 'Sarah Alotaibi', 'خالد العتيبي',
  ];
  const groups = s.dedupeNames(names);
  assert.equal(groups.length, 2);
  const flat = groups.map((g) => g.names.join('|')).join(' ');
  assert.match(flat, /محمد الشهري\|Mohammed Alshehri/);
  assert.ok(!groups.some((g) => g.names.includes('محمود الشهري')));
});

test('empty and garbage input', () => {
  assert.equal(s.matchNames('', 'Mohammed').verdict, 'no');
  assert.equal(s.nameSimilarity('!!!', '???'), 0);
});

test('CLI match and dedupe', () => {
  const bin = path.join(__dirname, '..', 'bin', 'shabah.js');
  const out = execFileSync(process.execPath, [bin, 'match', 'محمد الشهري', 'Mohammed Alshehri'], { encoding: 'utf8' });
  assert.match(out, /MATCH \(1\)/);
  const no = spawnSync(process.execPath, [bin, 'match', 'محمد', 'Mahmoud'], { encoding: 'utf8' });
  assert.equal(no.status, 1);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shabah-'));
  const file = path.join(dir, 'names.txt');
  fs.writeFileSync(file, 'محمد الشهري\nMohammed Alshehri\nسارة\n');
  const dedupe = execFileSync(process.execPath, [bin, 'dedupe', file], { encoding: 'utf8' });
  assert.match(dedupe, /group: محمد الشهري \| Mohammed Alshehri/);
});

test('ESM entry', async () => {
  const esm = await import('../src/index.mjs');
  assert.equal(typeof esm.matchNames, 'function');
  assert.equal(esm.default, esm.matchNames);
  assert.ok(esm.KNOWN_NAMES.length > 100);
});
