// select2 4.0.x from npm (it was the Atmosphere package natestrauser:select2).
// Its CommonJS build exports a function that installs the plugin on the
// given jQuery: the global $, which is the app's npm jquery.
// The CSS is a copy of node_modules/select2/dist/css/select2.css in
// client/lib/select2/, so that Meteor merges it before the app's own CSS
// (as for Bootstrap, see bootstrap.js). scripts/copy-vendor-css.js makes the
// copy on every `meteor npm install`.
import $ from 'jquery';
import installSelect2 from 'select2';

installSelect2(window, $);

// Inside a Bootstrap 5 modal, open the dropdown inside the modal: the modal
// keeps the focus inside itself, so a dropdown at the end of <body> (select2's
// default) can't be used (options can't be clicked, the search field can't be
// typed in). Bootstrap 3 didn't trap the focus this way.
const select2 = $.fn.select2;
$.fn.select2 = function(options) {
    if (typeof options === 'string') {
        return select2.apply(this, arguments);
    }
    return this.each(function() {
        const $modal = $(this).closest('.modal');
        const config = $.extend({}, options);
        if ($modal.length && !config.dropdownParent) {
            config.dropdownParent = $modal;
        }
        select2.call($(this), config);
    });
};
$.fn.select2.defaults = select2.defaults;
$.fn.select2.amd = select2.amd;
