import { currentProject } from '../../../lib/current_project.js';
// Import Highlight.js
import 'highlight.js/styles/github.css';
import hljs from 'highlight.js';
import moment from 'moment';
// Import collections
import { Projects } from '../../../../lib/collections/projects.js';

// Shared by this file's functions (they were implicit globals, which
// Meteor 3's strict-mode modules don't allow).
let version;
/*****************************************************************************/
/* VizVersions: Event Handlers */
/*****************************************************************************/
Template.VizVersions.events({
});

/*****************************************************************************/
/* VizVersions: Helpers */
/*****************************************************************************/
Template.VizVersions.helpers({
    versions: function() {
        var prettifiedData = [];
        // The project as the page opened it (not reactive, as before)
        var thisProject = Tracker.nonreactive(currentProject);
        for (version in thisProject.versions) {
            if (typeof thisProject.versions[version].diff !== 'undefined') {
                var thisData = {
                    "id": thisProject.versions[version].id,
                    "number": thisProject.versions[version].number,
                    "updatedAtBy": thisProject.versions[version].updatedAtBy,
                    "updatedAt": thisProject.versions[version].updatedAt,
                    "updatedAtRelative": moment(thisProject.versions[version].updatedAt).calendar(),
                    "diff": JSON.stringify(JSON.parse(thisProject.versions[version].diff), null, '\t'),
                };
                prettifiedData.push(thisData);
            }
        }
        return prettifiedData;
    },
});

/*****************************************************************************/
/* VizVersions: Lifecycle Hooks */
/*****************************************************************************/
Template.VizVersions.onCreated(function () {
});

Template.VizVersions.onRendered(function () {
    // Highlight.js
    $("code").each(function(i, block) {
        hljs.highlightBlock(block);
    });
});

Template.VizVersions.onDestroyed(function () {
});
