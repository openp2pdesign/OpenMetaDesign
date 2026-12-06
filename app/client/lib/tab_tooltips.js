// Tooltips on a template's tab links (their title). Bootstrap 5 allows only
// one component per element, and a tab link is already a Tab, so the tooltip
// goes on its <li>, which takes the link's title.
//   tabTooltips(templateInstance, tooltipOptions)
import { $ } from 'meteor/jquery';

export const tabTooltips = function(template, options) {
    template.$('[data-bs-toggle="tab"][title]').each(function() {
        const $item = $(this).closest('li');
        $item.attr('title', $(this).attr('title'));
        $(this).removeAttr('title');
        $item.tooltip(options);
    });
};
