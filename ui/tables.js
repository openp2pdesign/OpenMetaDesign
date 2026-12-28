// The product's tables (activities, flows, contradictions), added to the
// platform's Tables, with OMD's prefix (other products can add theirs), and
// drawn by its dataTable template. Imported by client.js after the buttons,
// whose templates the Actions columns use.
import { Template } from 'meteor/templating';
import moment from 'moment';
import { Tables } from '/imports/platform/api.js';
import { Activities, Flows, Contradictions } from '../both.js';

// Table of activities
Tables.OmdActivities = {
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
        tmpl: Template.OmdActivitiesButtons
    }],
    responsive: true,
    autoWidth: false
};


// Table of flows
Tables.OmdFlows = {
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
        tmpl: Template.OmdFlowButtons
    }],
    responsive: true,
    autoWidth: false
};


// Table of contradictions
Tables.OmdContradictions = {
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
        tmpl: Template.OmdContradictionButtons
    }],
    responsive: true,
    autoWidth: false
};
