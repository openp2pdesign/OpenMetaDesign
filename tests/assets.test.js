// Every file named with asset('...') or {{omdAsset '...'}} is in public/ (the platform's tests/assets.js finds only
// whole addresses, /product/...), and nothing but paths.js, brand.js and tokens.json writes an address.
// Run by the platform's bin/check-product (node --test).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  ['node_modules', 'public', 'tests', '.git'].includes(e.name) ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const sources = walk(root).filter(f => /\.(js|html|css)$/.test(f)).map(f => [path.relative(root, f), fs.readFileSync(f, 'utf8')]);

test('every asset is a file of public/', () => {
  const named = sources.flatMap(([f, text]) => [...text.matchAll(/(?:\basset\(|\bomdAsset )'([^']+)'/g)].map(m => [f, m[1]]));
  assert.ok(named.length > 20, 'assets found: ' + named.length);
  assert.deepStrictEqual(named.filter(([, a]) => a !== '...' && !fs.existsSync(path.join(root, 'public', a))), []);
});

test('only paths.js and brand.js write the address of public/, and nothing names OMD\'s folder', () => {
  const writes = sources.filter(([, text]) => /["'(]\/?product\//.test(text)).map(([f]) => f).sort();
  assert.deepStrictEqual(writes, ['brand.js', 'paths.js']);
  assert.deepStrictEqual(sources.filter(([, text]) => /['"]\/?imports\/product\//.test(text)).map(([f]) => f), []);
});
