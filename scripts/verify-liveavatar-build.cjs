const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const expected = 'https://api.rvalelabs.io/liveavatar/token';
assert.equal(process.env.REACT_APP_LIVEAVATAR_TOKEN_URL, expected, 'Production broker URL must be exported at build time');
const bundleDir = 'build/static/js';
const files = fs.readdirSync(bundleDir).filter((file) => file.endsWith('.js'));
assert.ok(files.some((file) => fs.readFileSync(path.join(bundleDir, file), 'utf8').includes(expected)), 'The published JavaScript does not contain the public LiveAvatar broker URL');
console.log('Verified public LiveAvatar broker URL in production JavaScript.');
