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
import { Activities } from '../../../both.js';
import { Flows } from '../../../both.js';

// Shared by this file's functions
let thisProjectID;

/*****************************************************************************/
/* Flows: Event Handlers */
/*****************************************************************************/
Template.OmdFlows.events({
    // Show the div that enable the creation of flows
    'click #create-flow-button': function(event, template) {
        event.preventDefault();
        // Launch the modal
        Modal.show('OmdFlow', function() {
            return {
                "projectId": thisProjectID,
                "flowId": 'new flow',
                "mode": "add"
            }
        });
    },
});

/*****************************************************************************/
/* Flows: Helpers */
/*****************************************************************************/
Template.OmdFlows.helpers({
    tabularSelector: function() {
        return {'projectId': this._id};
    }
});

/*****************************************************************************/
/* Flows: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdFlows.onCreated(function() {
    // (Its data: the page's subscriptions, project_page.js)
    // Get project ID
    thisProjectID = this.data._id;
});

Template.OmdFlows.onRendered(function() {
    // Make the table responsive
    $("table.reactive-table").wrap("<div class='table table-responsive'></div>");
});

Template.OmdFlows.onDestroyed(function() {});
