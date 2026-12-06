import { Activities } from '/imports/product/both.js';

/*****************************************************************************/
/* ActivitiesButtons: Event Handlers */
/*****************************************************************************/
Template.OmdActivitiesButtons.events({
    // Launch the modal for the activity
    'click .edit-activity': function(event, template) {
        event.preventDefault();
        // Get IDs of project, process, activity
        var thisActivityID = this._id;
        var thisActivity = Activities.findOne({ '_id':thisActivityID });
        var thisProjectID = thisActivity.projectId;
        var thisProcessID = thisActivity.processId;
        // Launch the modal
        Modal.show('OmdActivity', function() {
            return {
                "project": thisProjectID,
                "process": thisProcessID,
                "activity": thisActivityID,
                "mode": "edit"
            }
        });
    },
});

/*****************************************************************************/
/* ActivitiesButtons: Helpers */
/*****************************************************************************/
Template.OmdActivitiesButtons.helpers({
});

/*****************************************************************************/
/* ActivitiesButtons: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdActivitiesButtons.onCreated(function () {
});

Template.OmdActivitiesButtons.onRendered(function () {
});

Template.OmdActivitiesButtons.onDestroyed(function () {
});
