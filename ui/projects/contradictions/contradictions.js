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
import { Activities } from '/imports/product/both.js';
import { Contradictions } from '/imports/product/both.js';

/*****************************************************************************/
/* Contradictions: Event Handlers */
/*****************************************************************************/
Template.OmdContradictions.events({
    // Show the div that enable the creation of contradictions
    'click #create-contradiction-button': function(event, template) {
        event.preventDefault();
        // Launch the modal
        Modal.show('OmdContradiction', function() {
            return {
                "projectId": thisProjectID,
                "contradictionId": 'new contradiction',
                "mode": "add"
            }
        });
    },
});

/*****************************************************************************/
/* Contradictions: Helpers */
/*****************************************************************************/
Template.OmdContradictions.helpers({
    tabularSelector: function() {
        return {'projectId': this._id};
    }
});

/*****************************************************************************/
/* Contradictions: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdContradictions.onCreated(function() {
    Meteor.subscribe('projects');
    Meteor.subscribe('activities');
    Meteor.subscribe('contradictions');
    // Get project ID
    thisProjectID = this.data._id;
});

Template.OmdContradictions.onRendered(function() {
    // Make the table responsive
    $("table.reactive-table").wrap("<div class='table table-responsive'></div>");
});

Template.OmdContradictions.onDestroyed(function() {});
