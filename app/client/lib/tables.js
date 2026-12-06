// The app's tables, drawn by the dataTable template (client/lib/data_table):
// {{> dataTable table=Tables.Flows selector=... class="..."}}.
import { Template } from 'meteor/templating';
import { Meteor } from 'meteor/meteor';
import { moment } from 'meteor/momentjs:moment';
import { Projects } from '../../lib/collections/projects.js';
import { Activities } from '../../lib/collections/activities.js';
import { Flows } from '../../lib/collections/flows.js';
import { Contradictions } from '../../lib/collections/contradictions.js';
import { Discussions } from '../../lib/collections/discussions.js';

export const Tables = {};

Template.registerHelper('Tables', Tables);

// Table of users
Tables.Users = {
    collection: Meteor.users,
    pub: "adminUsers",
    columns: [{
        data: "username",
        title: '<i class="fa fa-id-card" aria-hidden="true"></i> Username'
    }, {
        data: "emails.[0].address",
        title: '<i class="fa fa-envelope" aria-hidden="true"></i> E-mail'
    }, {
        data: "profile.firstName",
        title: '<i class="fa fa-user" aria-hidden="true"></i> Name'
    }, {
        data: "profile.lastName",
        title: '<i class="fa fa-user" aria-hidden="true"></i> Surname'
    }, {
        data: "profile.bio",
        title: '<i class="fa fa-user-circle-o" aria-hidden="true"></i> Bio'
    }, {
        // Roles are in the role-assignment collection since alanning:roles 3
        title: '<i class="fa fa-graduation-cap" aria-hidden="true"></i> Roles',
        tmpl: Template.UserRoles
    }, {
        title: "Actions",
        tmpl: Template.EditUser
    }],
    responsive: true,
    autoWidth: false
};

// Table of projects
Tables.Projects = {
    collection: Projects,
    pub: "projects",
    columns: [{
        data: "_id",
        title: '<i class="fa fa-file" aria-hidden="true"></i> ID'
    }, {
        data: "title",
        title: '<i class="fa fa-book" aria-hidden="true"></i> Title'
    }, {
        data: "createdBy",
        title: '<i class="fa fa-user" aria-hidden="true"></i> Created by'
    }, {
        data: "createdAt",
        title: '<i class="fa fa-clock-o" aria-hidden="true"></i> Created at',
        render: function(val, type, doc) {
            if (val instanceof Date) {
                return moment(val).calendar() + " -- " + val;
            } else {
                return "Never";
            }
        }
    }, {
        title: '<i class="fa fa-tasks" aria-hidden="true"></i> Actions',
        tmpl: Template.EditProject
    }],
    responsive: true,
    autoWidth: false
};


// Table of invited projects
Tables.InvitedProjects = {
    collection: Projects,
    pub: "projects",
    columns: [{
        data: "_id",
        title: '<i class="fa fa-file" aria-hidden="true"></i> ID'
    }, {
        data: "title",
        title: '<i class="fa fa-book" aria-hidden="true"></i> Title'
    }, {
        data: "createdBy",
        title: '<i class="fa fa-user" aria-hidden="true"></i> Created by'
    }, {
        data: "createdAt",
        title: '<i class="fa fa-clock-o" aria-hidden="true"></i> Created at',
        render: function(val, type, doc) {
            if (val instanceof Date) {
                return moment(val).calendar() + " -- " + val;
            } else {
                return "Never";
            }
        }
    }, {
        title: '<i class="fa fa-tasks" aria-hidden="true"></i> Actions',
        tmpl: Template.JoinProject
    }],
    responsive: true,
    autoWidth: false
};


// Table of activities
Tables.Activities = {
    collection: Activities,
    pub: "activities",
    columns: [{
        data: "_id",
        title: '<i class="fa fa-file" aria-hidden="true"></i> ID'
    }, {
        data: "activityData.number",
        title: '<i class="fa fa-list-ol" aria-hidden="true"></i> #'
    }, {
        data: "activityData.title",
        title: '<i class="fa fa-book" aria-hidden="true"></i> Title'
    }, {
        data: "createdBy",
        title: '<i class="fa fa-user" aria-hidden="true"></i> Created by'
    }, {
        data: "createdAt",
        title: '<i class="fa fa-clock-o" aria-hidden="true"></i> Created at',
        render: function(val, type, doc) {
            if (val instanceof Date) {
                return moment(val).calendar() + " -- " + val;
            } else {
                return "Never";
            }
        }
    }, {
        title: '<i class="fa fa-tasks" aria-hidden="true"></i> Actions',
        tmpl: Template.ActivitiesButtons
    }],
    responsive: true,
    autoWidth: false
};


// Table of flows
Tables.Flows = {
    collection: Flows,
    pub: "flows",
    columns: [{
        data: "_id",
        title: '<i class="fa fa-file" aria-hidden="true"></i> ID'
    }, {
        data: "flowData.title",
        title: '<i class="fa fa-book" aria-hidden="true"></i> Title'
    }, {
        data: "createdBy",
        title: '<i class="fa fa-user" aria-hidden="true"></i> Created by'
    }, {
        data: "createdAt",
        title: '<i class="fa fa-clock-o" aria-hidden="true"></i> Created at',
        render: function(val, type, doc) {
            if (val instanceof Date) {
                return moment(val).calendar() + " -- " + val;
            } else {
                return "Never";
            }
        }
    }, {
        title: '<i class="fa fa-tasks" aria-hidden="true"></i> Actions',
        tmpl: Template.FlowButtons
    }],
    responsive: true,
    autoWidth: false
};


// Table of contradictions
Tables.Contradictions = {
    collection: Contradictions,
    pub: "contradictions",
    columns: [{
        data: "_id",
        title: '<i class="fa fa-file" aria-hidden="true"></i> ID'
    }, {
        data: "contradictionData.title",
        title: '<i class="fa fa-book" aria-hidden="true"></i> Title'
    }, {
        data: "createdBy",
        title: '<i class="fa fa-user" aria-hidden="true"></i> Created by'
    }, {
        data: "createdAt",
        title: '<i class="fa fa-clock-o" aria-hidden="true"></i> Created at',
        render: function(val, type, doc) {
            if (val instanceof Date) {
                return moment(val).calendar() + " -- " + val;
            } else {
                return "Never";
            }
        }
    }, {
        title: '<i class="fa fa-tasks" aria-hidden="true"></i> Actions',
        tmpl: Template.ContradictionButtons
    }],
    responsive: true,
    autoWidth: false
};

// Table of discussions
Tables.Discussions = {
    collection: Discussions,
    pub: "discussions",
    extraFields: ['icon'],
    columnDefs: [{
        "targets": 2,
        "className": "text-center",
        "width": "50px"
    }],
    columns: [{
        data: "_id",
        title: '<i class="fa fa-file" aria-hidden="true"></i> ID'
    }, {
        data: "attachedToDescription",
        title: '<i class="fa fa-book" aria-hidden="true"></i> Element',
        render: function(val, type, doc) {
            return '<i class="'+doc.icon+'"></i> '+val;
        }
    }, {
        data: "numberOfComments",
        title: '<i class="fa fa-comments" aria-hidden="true"></i>',
        render: function(val, type, doc) {
            return '<span class="badge rounded-pill bg-secondary">'+val+'</span>';
        }
    }, {
        data: "createdBy",
        title: '<i class="fa fa-user" aria-hidden="true"></i> Created by'
    }, {
        data: "createdAt",
        title: '<i class="fa fa-clock-o" aria-hidden="true"></i> Created at',
        render: function(val, type, doc) {
            if (val instanceof Date) {
                return moment(val).calendar() + " -- " + val;
            } else {
                return "Never";
            }
        }
    }, {
        title: '<i class="fa fa-tasks" aria-hidden="true"></i> Actions',
        tmpl: Template.DiscussionButtons
    }],
    responsive: true,
    autoWidth: false
};
