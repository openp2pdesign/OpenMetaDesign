// Bootstrap 3 datetimepicker (eonasdan) 4.17.x from npm (it was the
// Atmosphere package tsega:bootstrap3-datetimepicker). It installs itself on
// require('jquery'), the app's npm jquery, which is also the global $.
// The CSS is a copy of
// node_modules/eonasdan-bootstrap-datetimepicker/build/css/bootstrap-datetimepicker.css
// in client/lib/datetimepicker/, so that Meteor merges it before the app's
// own CSS (as for Bootstrap, see bootstrap.js): copy it again after updating.
import 'eonasdan-bootstrap-datetimepicker';
