// select2 4.0.x from npm (it was the Atmosphere package natestrauser:select2).
// Its CommonJS build exports a function that installs the plugin on the
// given jQuery: the global $, which is the app's npm jquery.
// The CSS is a copy of node_modules/select2/dist/css/select2.css in
// client/lib/select2/, so that Meteor merges it before the app's own CSS
// (as for Bootstrap, see bootstrap.js): copy it again after updating select2.
import $ from 'jquery';
import installSelect2 from 'select2';

installSelect2(window, $);
