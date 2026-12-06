// Copies the product's public files (app/imports/product/public/, if any) to
// app/public/product/, where Meteor serves them at /product/... The copy is
// not in git (app/.gitignore). Run by `meteor npm install` (postinstall),
// `meteor npm run copy-product-public`, bin/use-product and the Dockerfile.
// Run it again after changing a file in the product's public/.
const fs = require('fs');
const path = require('path');

const app = path.join(__dirname, '..');
const source = path.join(app, 'imports', 'product', 'public');
const target = path.join(app, 'public', 'product');

fs.rmSync(target, { recursive: true, force: true });
if (fs.existsSync(source)) {
    fs.cpSync(source, target, { recursive: true });
    let count = 0;
    const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).forEach(entry => {
        if (entry.isDirectory()) walk(path.join(dir, entry.name)); else count++;
    });
    walk(target);
    console.log('copy-product-public: ' + count + ' files to public/product/');
} else {
    console.log('copy-product-public: the product has no public/ folder');
}
