// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
import { shown } from '../shown_activity.js';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";
/*****************************************************************************/
/* ActivityDelete: Event Handlers */
/*****************************************************************************/
Template.OmdActivityDelete.events({
    'click #delete-activity-button': function(event) {
        event.preventDefault();
        Meteor.call('deleteActivity', this.project._id, this.process.id, this.activity.id, function(error, result) {
            if (error) {
                var errorNotice = new PNotify({
                    type: 'error',
                    title: 'Error',
                    text: 'There was an error in deleting the activity',
                    icon: 'fa fa-random',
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
                // Close the modal, since there is no activity any longer
                Modal.hide('OmdActivity');
                // Add notification
                var successNotice = new PNotify({
                    type: 'success',
                    title: 'Success',
                    text: 'Activity successfully deleted.',
                    icon: 'fa fa-randoms',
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
    'click #cancel-delete-activity-button': function(event) {
        event.preventDefault();
        $('.nav-tabs a[href="#activity-view-tab"]').tab('show');
    }
});

/*****************************************************************************/
/* ActivityDelete: Helpers */
/*****************************************************************************/
Template.OmdActivityDelete.helpers({
    data: function() {
        // Return helper values for the template
        return {
            "project": shown.project,
            "process": this.process,
            "activity": shown.activity
        }
    }
});

/*****************************************************************************/
/* ActivityDelete: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdActivityDelete.onCreated(function() {});

Template.OmdActivityDelete.onRendered(function() {});

Template.OmdActivityDelete.onDestroyed(function() {});
