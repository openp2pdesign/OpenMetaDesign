// Bootstrap 3 from npm (replaces the twbs:bootstrap Atmosphere package).
// Only the JS is imported here: it needs the global jQuery provided by
// Meteor's jquery package. The CSS is a copy of
// node_modules/bootstrap/dist/css/bootstrap.css in client/lib/bootstrap/,
// so that Meteor merges it before the app's own CSS (an imported
// node_modules CSS would be injected after it and override it).
// Glyphicon fonts are in public/fonts/.
import 'bootstrap/dist/js/bootstrap.js';
