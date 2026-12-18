#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const s = require('../src/index.cjs');

const argv = process.argv.slice(2);
const json = argv.includes('--json');
let threshold;
const args = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--json') continue;
  if (argv[i] === '--threshold') {
    threshold = Number(argv[++i]);
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
      console.error('shabah: --threshold needs a number between 0 and 1');
      process.exit(1);
    }
    continue;
  }
  args.push(argv[i]);
}
const cmd = args.shift();
const readLines = (file) =>
  fs.readFileSync(file, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

function usage() {
  console.log(`shabah (شبه) — Arabic name matching across scripts

Usage:
  shabah match "<name A>" "<name B>"    score + verdict + reasons
  shabah dedupe <names.txt>             group likely duplicates (one name per line)
  shabah search "<name>" <names.txt>    rank names.txt (one per line) against <name>

Options:
  --json                 machine-readable output
  --threshold <0..1>     dedupe: grouping cutoff (default 0.9); search: minimum score (default 0.65)`);
}

try {
  if (cmd === 'match') {
    const result = s.matchNames(args[0] || '', args[1] || '');
    if (json) {
      console.log(JSON.stringify(result));
      process.exit(result.verdict === 'no' ? 1 : 0);
    }
    console.log(`${result.verdict.toUpperCase()} (${result.score})`);
    for (const r of result.reasons) console.log(' ', r);
    process.exit(result.verdict === 'no' ? 1 : 0);
  } else if (cmd === 'dedupe') {
    if (!args[0]) throw new Error('dedupe needs a file');
    const groups = s.dedupeNames(readLines(args[0]), threshold === undefined ? {} : { threshold });
    if (json) console.log(JSON.stringify(groups));
    else if (!groups.length) console.log('no likely duplicates');
    if (!json) for (const g of groups) console.log('group:', g.names.join(' | '));
  } else if (cmd === 'search') {
    if (!args[0] || !args[1]) throw new Error('search needs a name and a file');
    const found = s.findMatches(args[0], readLines(args[1]), threshold === undefined ? {} : { threshold });
    if (json) console.log(JSON.stringify(found));
    else if (!found.length) console.log('no matches');
    else for (const m of found) console.log(`${m.verdict.toUpperCase()} (${m.score})  ${m.name}`);
    process.exit(found.length ? 0 : 1);
  } else {
    usage();
    process.exit(cmd === '--help' || cmd === '-h' ? 0 : 1);
  }
} catch (err) {
  console.error('shabah:', err.message);
  process.exit(1);
}
