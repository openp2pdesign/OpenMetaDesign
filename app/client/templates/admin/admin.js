// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";
// Collections
import { Settings } from '../../../lib/collections/settings.js';
// The settings fields (the product's and the platform's)
import { settingsFields } from '../../../lib/product.js';

/*****************************************************************************/
/* Admin: Event Handlers */
/*****************************************************************************/
Template.Admin.events({
    'click #save-settings': function(event) {
        event.preventDefault();

        // Every field of the form, by its key
        var values = {};
        $('.platform-setting').each(function() {
            values[$(this).attr('data-key')] = $(this).val();
        });

        Meteor.call('updateSettings', values, function(error, result) {
            if (error) {
                var errorNotice = new PNotify({
                    type: 'error',
                    title: 'Error',
                    text: 'There was an error in updating the settings',
                    icon: 'fa fa-cogs',
                    addclass: 'pnotify stack-topright',
                    animate: {
                        animate: true,
                        in_class: 'slideInDown',
                        out_class: 'slideOutUp'
                    },
                    buttons: {
                        closer: true,
                        sticker: false
                    }
                });
                errorNotice.get().click(function() {
                    errorNotice.remove();
                });
            } else {
                var successNotice = new PNotify({
                    type: 'success',
                    title: 'Success',
                    text: 'Settings successfully updated.',
                    icon: 'fa fa-cogs',
                    addclass: 'pnotify stack-topright',
                    animate: {
                        animate: true,
                        in_class: 'slideInDown',
                        out_class: 'slideOutUp'
                    },
                    buttons: {
                        closer: true,
                        sticker: false
                    }
                });
                successNotice.get().click(function() {
                    successNotice.remove();
                });
            }
        });
    },
});

/*****************************************************************************/
/* Admin: Helpers */
/*****************************************************************************/
Template.Admin.helpers({
    // The form's fields, with their stored values (secret ones come from
    // the adminSettings publication)
    settingsFields: function() {
        var stored = Settings.findOne() || {};
        return settingsFields.map(function(field) {
            return Object.assign({}, field, {
                textarea: field.type === 'textarea',
                value: stored[field.key]
            });
        });
    }
});

/*****************************************************************************/
/* Admin: Lifecycle Hooks */
/*****************************************************************************/
Template.Admin.onCreated(function() {
    // Access settings: the public ones and, for admins, the secret ones
    Meteor.subscribe('settings');
    Meteor.subscribe('adminSettings');
});

Template.Admin.onRendered(function() {});

Template.Admin.onDestroyed(function() {});

// DataTables' Bootstrap CSS (DataTables itself: client/lib/data_table)
import 'datatables.net-bs5/css/dataTables.bootstrap5.css';
