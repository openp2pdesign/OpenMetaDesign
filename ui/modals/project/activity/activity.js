import { tabTooltips } from '/imports/platform/api.js';
// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";
// jquery
import { $ } from 'meteor/jquery';
// Random id
import { Random } from 'meteor/random';
// Load Projects and Settings
import { Projects } from '/imports/platform/api.js';
import { Settings } from '/imports/platform/api.js';
import { shown } from '../shown_activity.js';

// Shared by this file's functions (they were implicit globals, which
// Meteor 3's strict-mode modules don't allow).
let thisProjectID, thisProcessID, thisActivityID;

/*****************************************************************************/
/* Activity: Event Handlers */
/*****************************************************************************/
Template.OmdActivity.events({
    'click #discuss-tab-li': function(event, template) {
        event.preventDefault();
        // Set the discussion session
        Session.set('discussionToShow', shown.project._id + "-" + shown.activity.id);
    },
});

/*****************************************************************************/
/* Activity: Helpers */
/*****************************************************************************/
Template.OmdActivity.helpers({
    data: function() {
        // Return helper values for the template
        return {
            "project": shown.project,
            "process": shown.process,
            "activity": shown.activity,
            "mode": this.mode
        }
    },
    equals: function(a, b) {
        // Compare variables, for if section in Blaze template
        return a == b;
    },
    isEditMode: function() {
        if (this.mode == "edit") {
            return true;
        } else {
            return false;
        }
    }
});

/*****************************************************************************/
/* Activity: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdActivity.onCreated(function() {
    // Access projects
    Meteor.subscribe('projects');
    // Load variables
    thisProjectID = this.data.project;
    if (this.data.process === "none") {
        thisProcessID = _.find(Projects.findOne({
            '_id': thisProjectID
        }).processes, function(item) {
            return item.title == "Customer activities";
        });
        thisProcessID = thisProcessID.id;
    } else {
        thisProcessID = this.data.process;
    }
    thisActivityID = this.data.activity;
    Session.set('thisProject', thisProjectID);
    Session.set('thisActivity', thisActivityID);
    Session.set('discussionToShow', thisProjectID + "-" + thisActivityID);
    // Load the current project
    shown.project = Projects.findOne({
        '_id': thisProjectID
    });
    // Load the current process
    shown.process = _.find(shown.project.processes, function(item) {
        return item.id == thisProcessID;
    });
    // Load the activity
    if (this.data.mode == "edit") {
        // Edit mode
        // Load the current activity
        shown.activity = _.find(shown.process.activities, function(item) {
            return item.id == thisActivityID;
        });
    } else {
        // Add mode
        // Load a default empty activity
        shown.activity = {
            "title": "A new activity",
            "description": "Write here a description of the activity.",
            "subject": "Who is doing the activity?",
            "object": "What is the object of the activity?",
            "outcome": "What is the outcome of the activity?",
            "tools": "Which are the tools, knowledge and systems used in the activity?",
            "rules": "Which are the rules followed in the activity?",
            "roles": "How is the work in the activity organized into roles?",
            "community": "Which is the greater community where the activity takes place?",
            "time": {
                "start": new Date(),
                "end": new Date()
            },
            "participation": "Full control"
        }
    }

});

Template.OmdActivity.onRendered(function() {
    // Enable tooltips in the tabs
    tabTooltips(this, {
        trigger: 'hover',
        placement: 'top',
        animate: true,
        delay: 500,
        container: 'body'
    });
});

Template.OmdActivity.onDestroyed(function() {});
