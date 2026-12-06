import { currentProjectId } from '../../../lib/current_project.js';
// Import Highlight.js
import 'highlight.js/styles/github.css';
import hljs from 'highlight.js';
// Import collections
import { Projects } from '../../../../lib/collections/projects.js';
/*****************************************************************************/
/* VizJson: Event Handlers */
/*****************************************************************************/
Template.VizJson.events({
});

/*****************************************************************************/
/* VizJson: Helpers */
/*****************************************************************************/
Template.VizJson.helpers({
    jsoncode: function() {
        var data = Projects.findOne({
            '_id': currentProjectId()
        });
        return JSON.stringify(data, null, '\t');
    },
});

/*****************************************************************************/
/* VizJson: Lifecycle Hooks */
/*****************************************************************************/
Template.VizJson.onCreated(function () {
    // Access this specific project
    self.subscription = Meteor.subscribe('projects');
});

Template.VizJson.onRendered(function () {
    // Highlight.js
    $("code").each(function(i, block) {
        hljs.highlightBlock(block);
    });
});

Template.VizJson.onDestroyed(function () {
});
