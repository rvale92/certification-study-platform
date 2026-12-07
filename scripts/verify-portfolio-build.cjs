const assert = require('node:assert/strict');
const fs = require('node:fs');
assert.equal(require('../package.json').homepage, 'https://rvalelabs.io');
assert.equal(fs.readFileSync('build/CNAME', 'utf8').trim(), 'rvalelabs.io');
assert.ok(fs.existsSync('build/portfolio.html'), 'Missing direct HTTP-200 portfolio entry point');
assert.equal(fs.readFileSync('build/portfolio.html', 'utf8'), fs.readFileSync('build/index.html', 'utf8'));
assert.match(fs.readFileSync('build/portfolio.html', 'utf8'), /src="\/static\/js\//);
console.log('Portfolio entry point, root assets, and custom domain verified.');
