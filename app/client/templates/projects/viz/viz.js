import { tabTooltips } from '../../../lib/tab_tooltips.js';
// Import Moment
import moment from 'moment';
// Diff
let diff = require('deep-diff');
// Import collections
import { Projects } from '../../../../lib/collections/projects.js';
import { Settings } from '../../../../lib/collections/settings.js';
// What the product draws on the project page
import { projectPage } from '../../../product.js';
/*****************************************************************************/
/* ProjectsViz: Event Handlers */
/*****************************************************************************/
Template.ProjectsViz.events({
    'click .html-edit-button': function(event) {
        event.preventDefault();
        // Check the data embedded in the button
        item = event.currentTarget.innerHTML;
        var itemData = $(item).find('[data-mode]')[0].outerHTML;
        var dataFieldMode = $(itemData).data("mode");
        var dataFieldID = $(itemData).data("id");
        if (dataFieldMode == "edit") {
            // Edit button
            Modal.show('EditHtml', function() {
                return {
                    "project": thisProject._id,
                    "field": dataFieldID,
                    "mode": "edit"
                }
            });
        } else if (dataFieldMode == "discuss") {
            // Set the session variable for the discussion
            Session.set('discussionToShow', thisProject._id + "-" + dataFieldID);
            // Discuss button
            Modal.show('DiscussHtml', function() {
                return {
                    "project": thisProject._id,
                    "field": dataFieldID,
                    "mode": "discuss"
                }
            });
        }
    },
});

// The product's events on the project page (its buttons in the visualization)
Template.ProjectsViz.events(projectPage.events);

// The platform's own tabs; the product's come from projectPage.tabs. All of
// them are shown in the order of their `order`, the first one open.
const platformTabs = [{
    id: 'view-discussions',
    title: 'View all the discussions in this project',
    icon: 'fa fa-comments',
    template: 'Discussions',
    order: 30
}, {
    id: 'view-jsoncode',
    title: 'View the JSON of this project',
    icon: 'fa fa-database',
    template: 'VizJson',
    order: 60
}, {
    id: 'view-versions',
    title: 'View all the Versions of this project',
    icon: 'fa fa-history',
    template: 'VizVersions',
    order: 70
}];
const projectTabs = platformTabs.concat(projectPage.tabs).sort(function(a, b) {
    return a.order - b.order;
}).map(function(tab, index) {
    return Object.assign({}, tab, {
        active: index === 0
    });
});

/*****************************************************************************/
/* ProjectsViz: Helpers */
/*****************************************************************************/
Template.ProjectsViz.helpers({
    data: function() {
        return Projects.findOne({
            '_id': thisProject._id
        });
    },
    users: function() {
        return this.users;
    },
    projectTabs: function() {
        return projectTabs;
    },
    productPage: function() {
        return projectPage;
    },
});
/*****************************************************************************/
/* ProjectsViz: Lifecycle Hooks */
/*****************************************************************************/
Template.ProjectsViz.onCreated(function() {
    // Access settings
    Meteor.subscribe('settings');
    // Access this specific project
    self.subscription = Meteor.subscribe('projects');
    thisProject = this.data;
    // The product's subscriptions for its parts of the page
    projectPage.subscriptions.forEach(function(name) {
        Meteor.subscribe(name);
    });
});

Template.ProjectsViz.onRendered(function() {
    // Add tooltip to the tabs
    tabTooltips(this, {
        trigger: 'hover',
        placement: 'top'
    });
});

Template.ProjectsViz.onDestroyed(function() {});
