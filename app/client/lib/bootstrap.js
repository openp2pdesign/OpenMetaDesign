// Bootstrap 5 from npm. Only the JS is imported here (it uses
// @popperjs/core from npm for dropdowns and tooltips). With the global
// jQuery provided by Meteor's jquery package, it also adds its jQuery
// interface ($(...).modal(), .tooltip(), ...), which the app uses.
// The CSS is a copy of
// node_modules/bootstrap/dist/css/bootstrap.css in client/lib/bootstrap/,
// so that Meteor merges it before the app's own CSS (an imported
// node_modules CSS would be injected after it and override it). The copy is
// made by scripts/copy-vendor-css.js on every `meteor npm install` (or with
// `meteor npm run copy-css`) and is not committed.
import 'bootstrap/dist/js/bootstrap.js';
