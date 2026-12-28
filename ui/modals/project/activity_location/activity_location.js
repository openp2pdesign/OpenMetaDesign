// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";
// jquery
import { $ } from 'meteor/jquery';
// Load Projects and Settings
import { Projects } from '/imports/platform/api.js';
import { Settings } from '/imports/platform/api.js';
import { formSession } from '/imports/platform/api.js';
import { projectItem, lastEditor, savedOrSaid } from '../item_forms.js';
import { shown } from '../shown_activity.js';


/*****************************************************************************/
/* ActivityLocation: Event Handlers */
/*****************************************************************************/
Template.OmdActivityLocation.events({
    // Saves the changed fields, each with the value it started from; a new
    // address is geocoded on the server first (platform 0.4)
    'click #save-location-button': function(event, template) {
        event.preventDefault();
        template.form.save().then(function(result) {
            savedOrSaid(result, { saved: 'Activity successfully edited.', icon: 'icomoon-activity' });
        }).catch(function(error) {
            savedOrSaid({ status: 'error' }, { failed: 'There was an error in editing the activity' + (error && error.reason ? ': ' + error.reason : ''), icon: 'icomoon-activity' });
        });
    }
});

/*****************************************************************************/
/* ActivityLocation: Helpers */
/*****************************************************************************/
Template.OmdActivityLocation.helpers({
    data: function() {
        // Return helper values for the template
        return {
            "project": shown.project,
            "process": shown.process,
            "activity": shown.activity
        }
    }
});

/*****************************************************************************/
/* ActivityLocation: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdActivityLocation.onCreated(function() {
    // Access projects
    Meteor.subscribe('projects');
    // Load contents (already loaded in activity.js)
    shown.project = this.data.project;
    shown.process = this.data.process;
    shown.activity = this.data.activity;
});

Template.OmdActivityLocation.onRendered(function() {
    // The form rules (platform 0.4, formSession): the location's fields
    // copied when the form opens, followed live, the others' markers
    const projectId = this.data.project._id;
    const activityId = this.data.activity.id;
    this.form = formSession(this, {
        projectId: projectId,
        kind: 'activities',
        itemId: activityId,
        read: () => projectItem(projectId, 'activities', activityId),
        root: () => this.find('.activity-location'),
        changedBy: () => lastEditor(projectId),
        save: changes => Meteor.callAsync('editActivityLocationFields', projectId, activityId, changes)
    });
});

Template.OmdActivityLocation.onDestroyed(function() {});
