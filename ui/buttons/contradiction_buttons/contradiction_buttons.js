import { Contradictions } from '/imports/product/both.js';

/*****************************************************************************/
/* ContradictionButtons: Event Handlers */
/*****************************************************************************/
Template.OmdContradictionButtons.events({
    // Show the div that enable the edit of contradictions
    'click .edit-contradiction': function(event, template) {
        event.preventDefault();
        var thisContradiction = Contradictions.findOne({ '_id': template.data._id });
        // Launch modal
        Modal.show('OmdContradiction', function() {
            return {
                "projectId": thisContradiction.projectId,
                "contradictionId": template.data._id,
                "mode": "edit"
            }
        });
    },
});

/*****************************************************************************/
/* ContradictionButtons: Helpers */
/*****************************************************************************/
Template.OmdContradictionButtons.helpers({});

/*****************************************************************************/
/* ContradictionButtons: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdContradictionButtons.onCreated(function() {});

Template.OmdContradictionButtons.onRendered(function() {});

Template.OmdContradictionButtons.onDestroyed(function() {});
