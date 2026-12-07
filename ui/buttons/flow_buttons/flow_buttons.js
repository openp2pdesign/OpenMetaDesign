import { Flows } from '/imports/product/both.js';

/*****************************************************************************/
/* FlowButtons: Event Handlers */
/*****************************************************************************/
Template.OmdFlowButtons.events({
    // Show the div that enable the edit of flows
    'click .edit-flow': function(event, template) {
        event.preventDefault();
        var thisFlow = Flows.findOne({ '_id': template.data._id });
        // Launch modal
        Modal.show('OmdFlow', function() {
            return {
                "projectId": thisFlow.projectId,
                "flowId": template.data._id,
                "mode": "edit"
            }
        });
    },
});

/*****************************************************************************/
/* FlowButtons: Helpers */
/*****************************************************************************/
Template.OmdFlowButtons.helpers({});

/*****************************************************************************/
/* FlowButtons: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdFlowButtons.onCreated(function() {});

Template.OmdFlowButtons.onRendered(function() {});

Template.OmdFlowButtons.onDestroyed(function() {});
