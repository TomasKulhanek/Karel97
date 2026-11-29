#!/usr/bin/env node
// Convert between the original DOS bytecode and readable Karel source.
'use strict';
const fs = require('node:fs');
const C = require('../js/core');
const [operation, input, output] = process.argv.slice(2);
try {
  if (!['decode', 'encode'].includes(operation) || !input) {
    throw new Error('Usage: node scripts/kar.js decode input.KAR [output.txt]\n       node scripts/kar.js encode input.txt output.KAR');
  }
  let result;
  if (operation === 'decode') result = C.formatSource(C.decodeKar(fs.readFileSync(input)));
  else {
    if (!output) throw new Error('An output filename is required when encoding.');
    result = C.encodeKar(C.parseSource(fs.readFileSync(input, 'utf8')));
  }
  if (output) fs.writeFileSync(output, result); else process.stdout.write(result);
} catch (error) { console.error(error.message); process.exitCode = 1; }
