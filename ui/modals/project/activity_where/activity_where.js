/*****************************************************************************/
/* ActivityWhere: Event Handlers */
/*****************************************************************************/
Template.OmdActivityWhere.events({
});

/*****************************************************************************/
/* ActivityWhere: Helpers */
/*****************************************************************************/
Template.OmdActivityWhere.helpers({
    data: function() {
        // Return helper values for the template
        return {
            "project": thisProject,
            "process": this.process,
            "activity": thisActivity
        }
    }
});

/*****************************************************************************/
/* ActivityWhere: Lifecycle Hooks */
/*****************************************************************************/
Template.OmdActivityWhere.onCreated(function () {
});

Template.OmdActivityWhere.onRendered(function () {
});

Template.OmdActivityWhere.onDestroyed(function () {
});
