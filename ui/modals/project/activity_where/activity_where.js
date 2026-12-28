import { shown } from '../shown_activity.js';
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
            "project": shown.project,
            "process": this.process,
            "activity": shown.activity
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
