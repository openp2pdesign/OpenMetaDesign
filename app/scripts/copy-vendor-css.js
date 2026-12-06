// Copies the CSS of some npm packages into client/lib/, where Meteor merges
// it before the app's own CSS. CSS imported from node_modules is injected
// after the app's CSS instead, and would override it.
//
// Run by "postinstall" (meteor npm install / ci) and by "meteor npm run
// copy-css". The copies are not committed (see .gitignore).
const fs = require('fs');
const path = require('path');

const appDir = path.join(__dirname, '..');

// [source in node_modules, destination in the app]
const files = [
    ['bootstrap/dist/css/bootstrap.css',
        'client/lib/bootstrap/bootstrap.css'],
    ['select2/dist/css/select2.css',
        'client/lib/select2/select2.css'],
    ['@eonasdan/tempus-dominus/dist/css/tempus-dominus.css',
        'client/lib/datetimepicker/tempus-dominus.css']
];

let failed = false;
for (const [source, destination] of files) {
    const from = path.join(appDir, 'node_modules', source);
    const to = path.join(appDir, destination);
    if (!fs.existsSync(from)) {
        console.error(`copy-vendor-css: ${from} not found. ` +
            'Run "meteor npm install" in app/ first.');
        failed = true;
        continue;
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    console.log(`copy-vendor-css: ${source} -> ${destination}`);
}

if (failed) {
    process.exit(1);
}
