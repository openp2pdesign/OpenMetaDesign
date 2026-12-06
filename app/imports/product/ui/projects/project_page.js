import { Modal, currentProjectId } from '/imports/platform/api.js';
// What the product draws on the platform's project page
// (client/templates/projects/viz): its tabs (shown with the platform's,
// ordered by `order`; title: an i18n key), its main visualization, its column next to the
// description, its events and its subscriptions.
export const projectPage = {
    tabs: [{
        id: 'view-activities',
        title: 'omd_tab_activities',
        icon: 'icomoon-activity-negative',
        template: 'OmdActivities',
        order: 10
    }, {
        id: 'view-locations',
        title: 'omd_tab_locations',
        icon: 'fa fa-globe',
        template: 'OmdVizLocations',
        order: 20
    }, {
        id: 'view-flows',
        title: 'omd_tab_flows',
        icon: 'fa fa-random',
        template: 'OmdFlows',
        order: 40
    }, {
        id: 'view-contradictions',
        title: 'omd_tab_contradictions',
        icon: 'fa fa-exclamation-triangle',
        template: 'OmdContradictions',
        order: 50
    }],
    visualization: 'OmdVizVisualization',
    info: 'OmdProjectCommunity',
    // The buttons of the activities in the visualization
    events: {
        'click .activity-button': function(event) {
            event.preventDefault();
            // Check the data embedded in the button
            item = event.currentTarget.outerHTML;
            dataActivityMode = $(item).attr("data-activity-mode");
            dataProcessId = $(item).attr("data-process-id");
            dataActivityId = $(item).attr("data-activity-id");
            if (dataActivityMode == "edit") {
                // Edit button
                Modal.show('OmdActivity', function() {
                    return {
                        "project": currentProjectId(),
                        "process": dataProcessId,
                        "activity": dataActivityId,
                        "mode": "edit"
                    }
                });
            } else if (dataActivityMode == "add") {
                // Add button
                Modal.show('OmdActivity', function() {
                    return {
                        "project": currentProjectId(),
                        "process": dataProcessId,
                        "activity": dataActivityId,
                        "mode": "add"
                    }
                });
            }
        },
        'click .discuss-button': function(event) {
            event.preventDefault();
            Modal.show('OmdActivityDiscuss');
        },
        'click .flows-button': function(event) {
            event.preventDefault();
            Modal.show('ActivityFlows');
        },
        'click .issues-button': function(event) {
            event.preventDefault();
            Modal.show('ActivityIssues');
        },
        'click .delete-button': function(event) {
            event.preventDefault();
            // Check the data embedded in the button
            item = event.currentTarget.outerHTML;
            dataActivityId = $(item).attr("data-activity-id");
            // If there's an activity id, delete it
            if (dataActivityId) {
                Modal.show('OmdActivityDelete', function(event) {
                    return {
                        "project": currentProjectId(),
                        "activity": dataActivityId
                    }
                });
            }
        }
    },
    // The activity elements, for the contradictions in the visualization
    subscriptions: ['activityelements']
};
