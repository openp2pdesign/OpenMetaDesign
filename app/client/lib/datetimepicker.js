// Inline date and time pickers: Tempus Dominus 6 (@eonasdan/tempus-dominus),
// the Bootstrap 5 successor of eonasdan's bootstrap-datetimepicker 4 (used
// with Bootstrap 3 until v1.5). Its CSS is a copy of
// node_modules/@eonasdan/tempus-dominus/dist/css/tempus-dominus.css in
// client/lib/datetimepicker/, so that Meteor merges it before the app's own
// CSS (as for Bootstrap, see bootstrap.js). scripts/copy-vendor-css.js makes
// the copy on every `meteor npm install`.
//
//   const picker = inlineDateTimePicker(element, date);
//   pickedDate(picker)  // the chosen Date
import { TempusDominus, DateTime } from '@eonasdan/tempus-dominus';

// The app has Font Awesome 4 (Tempus Dominus defaults to Font Awesome 6)
const icons = {
    type: 'icons',
    time: 'fa fa-clock-o',
    date: 'fa fa-calendar',
    up: 'fa fa-chevron-up',
    down: 'fa fa-chevron-down',
    previous: 'fa fa-chevron-left',
    next: 'fa fa-chevron-right',
    today: 'fa fa-calendar-check-o',
    clear: 'fa fa-trash',
    close: 'fa fa-times'
};

export const inlineDateTimePicker = function(element, date) {
    const picker = new TempusDominus(element, {
        display: {
            inline: true,
            sideBySide: false,
            theme: 'light',
            icons: icons
        },
        localization: {
            // "December 2026" (the default, "December 26", reads as a date)
            dayViewHeaderFormat: { month: 'long', year: 'numeric' }
        }
    });
    if (date) {
        picker.dates.setValue(DateTime.convert(new Date(date)));
    }
    return picker;
};

export const pickedDate = function(picker) {
    const date = picker.dates.picked[0];
    return date ? new Date(date.valueOf()) : undefined;
};
