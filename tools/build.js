// Starts tools/build.py with whichever Python 3.9+ this system has.
// On Windows "python3" is often only a Microsoft Store shortcut, so every candidate is tried first.
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');

const candidates = process.platform === 'win32'
  ? [['python'], ['py', '-3'], ['python3']]
  : [['python3'], ['python']];
const check = 'import sys; sys.exit(0 if sys.version_info >= (3, 9) else 1)';

const python = candidates.find(([cmd, ...args]) =>
  spawnSync(cmd, [...args, '-c', check], { stdio: 'ignore' }).status === 0);

if (!python) {
  console.error('Python 3.9 or newer not found. Install it from https://www.python.org/downloads/ and try again.');
  process.exit(1);
}

const [cmd, ...args] = python;
const result = spawnSync(cmd, [...args, path.join(__dirname, 'build.py')], { stdio: 'inherit' });
process.exit(result.status ?? 1);
