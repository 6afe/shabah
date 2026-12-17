#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const s = require('../src/index.cjs');

const [cmd, ...args] = process.argv.slice(2);

function usage() {
  console.log(`shabah (شبه) — Arabic name matching across scripts

Usage:
  shabah match "<name A>" "<name B>"    score + verdict + reasons
  shabah dedupe <names.txt>             group likely duplicates (one name per line)`);
}

try {
  if (cmd === 'match') {
    const result = s.matchNames(args[0] || '', args[1] || '');
    console.log(`${result.verdict.toUpperCase()} (${result.score})`);
    for (const r of result.reasons) console.log(' ', r);
    process.exit(result.verdict === 'no' ? 1 : 0);
  } else if (cmd === 'dedupe') {
    const names = fs.readFileSync(args[0], 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
    const groups = s.dedupeNames(names);
    if (!groups.length) console.log('no likely duplicates');
    for (const g of groups) console.log('group:', g.names.join(' | '));
  } else {
    usage();
    process.exit(cmd === '--help' || cmd === '-h' ? 0 : 1);
  }
} catch (err) {
  console.error('shabah:', err.message);
  process.exit(1);
}
