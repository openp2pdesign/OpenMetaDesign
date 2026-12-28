import { Modal, currentProjectId } from '/imports/platform/api.js';
// What the product draws on the platform's project page, in the platform's
// shell ("layout": "shell" in product.json): its views (tabs, shown with the
// platform's, ordered by `order`: a project opens on the first), its part of
// the Overview, its events and its subscriptions. title (the tooltip), label
// (the name), short (the name under the icon on a tablet) and help (what the
// Details tab says in that view) are i18n keys. slug: the view's name in the
// address (?view=flows).
export const projectPage = {
    tabs: [{
        // First for now: the author will do research on Meta-Design
        id: 'omd-view-timeline',
        slug: 'timeline',
        title: 'omd_tab_timeline',
        label: 'omd_view_timeline',
        help: 'omd_help_timeline',
        icon: 'fa fa-tasks',
        template: 'OmdVizVisualization',
        order: 5
    }, {
        id: 'omd-view-activities',
        slug: 'activities',
        title: 'omd_tab_activities',
        label: 'omd_view_activities',
        help: 'omd_help_activities',
        // fa: the size and place of the other views' icons
        icon: 'fa icomoon-activity-negative',
        template: 'OmdActivities',
        order: 10
    }, {
        id: 'omd-view-locations',
        slug: 'locations',
        title: 'omd_tab_locations',
        label: 'omd_view_locations',
        help: 'omd_help_locations',
        icon: 'fa fa-globe',
        template: 'OmdVizLocations',
        order: 20
    }, {
        id: 'omd-view-flows',
        slug: 'flows',
        title: 'omd_tab_flows',
        label: 'omd_view_flows',
        help: 'omd_help_flows',
        icon: 'fa fa-random',
        template: 'OmdFlows',
        order: 40
    }, {
        id: 'omd-view-contradictions',
        slug: 'contradictions',
        title: 'omd_tab_contradictions',
        label: 'omd_view_contradictions',
        short: 'omd_view_contradictions_short',
        help: 'omd_help_contradictions',
        icon: 'fa fa-exclamation-triangle',
        template: 'OmdContradictions',
        order: 50
    }],
    info: 'OmdProjectCommunity',
    // The buttons of the activities in the visualization
    events: {
        'click .activity-button': function(event) {
            event.preventDefault();
            // Check the data embedded in the button
            const item = event.currentTarget.outerHTML;
            const dataActivityMode = $(item).attr("data-activity-mode");
            const dataProcessId = $(item).attr("data-process-id");
            const dataActivityId = $(item).attr("data-activity-id");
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
            const item = event.currentTarget.outerHTML;
            const dataActivityId = $(item).attr("data-activity-id");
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
    // What its views draw, whichever opens first (each view is in the page only
    // while it is shown). activityelements: for the contradictions in the timeline
    subscriptions: ['activities', 'flows', 'contradictions', 'activityelements']
};
