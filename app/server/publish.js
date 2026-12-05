import { Projects } from '../lib/collections/projects.js';
import { Settings } from '../lib/collections/settings.js';
import { Activities } from '../lib/collections/activities.js';
import { ActivityElements } from '../lib/collections/activity_elements.js';
import { Flows } from '../lib/collections/flows.js';
import { Contradictions } from '../lib/collections/contradictions.js';
import { Discussions } from '../lib/collections/discussions.js';
import { ProjectStats } from '../lib/collections/projectstats.js';
import { InvitedUsersToProjects } from '../lib/collections/invited_users_to_projects.js';


// Publish projects
Meteor.publish('projects', function(userId) {
    return Projects.find();
});
Meteor.publish('myprojects', function() {
    return Projects.find({'createdByID': this.userId });
});

// Publish users (public fields only: no e-mails)
Meteor.publish('usersList', function() {
    return Meteor.users.find({}, {
        fields: {
            'username': 1,
            'profile.firstName': 1,
            'profile.lastName': 1,
            'profile.bio': 1
        }
    });
});

// Each user gets their own role assignments (alanning:roles 3 doesn't
// publish them), for Roles.userIsInRole and {{#if isInRole 'admin'}}.
Meteor.publish(null, function () {
    if (this.userId) {
        return Meteor.roleAssignment.find({ 'user._id': this.userId });
    }
    this.ready();
});

// Publish users, for the tabular
Meteor.publishComposite("tabular_users", function (tableName, ids, fields) {
  check(tableName, String);
  check(ids, [String]);
  check(fields, Match.Optional(Object));

  if (this.unblock) this.unblock();

  // The users table is on the admin page: only admins get users (with
  // their emails) and their role assignments, for the Roles column and the
  // Make / Remove Admin button.
  const isAdmin = !!this.userId && Roles.userIsInRole(this.userId, 'admin');

  return {
    find: function () {
      if (this.unblock) this.unblock();

      if (!isAdmin) {
        return null;
      }
      // Only the users of the table's current page, as aldeed:tabular asks
      return Meteor.users.find({ _id: { $in: ids } }, {
            fields: {
                'emails': 1,
                'username': 1,
                'profile.firstName': 1,
                'profile.lastName': 1,
                'profile.bio': 1
            }
        });
    },
    children: [{
      find: function (user) {
        return Meteor.roleAssignment.find({ 'user._id': user._id });
      }
    }],
  };
});

// Publish activities, for the tabular
Meteor.publishComposite("tabular_activities", function (tableName, ids, fields) {
  check(tableName, String);
  check(ids, Array);
  check(fields, Match.Optional(Object));

  if (this.unblock) this.unblock();

  return {
    find: function () {
      if (this.unblock) this.unblock();

      return Activities.find({}, {
            fields: {
                'id': 1,
                'number': 1,
                'contradictionData.title': 1
            }
        });
    },
  };
});

// Publish flows, for the tabular
Meteor.publishComposite("tabular_flows", function (tableName, ids, fields) {
  check(tableName, String);
  check(ids, Array);
  check(fields, Match.Optional(Object));

  if (this.unblock) this.unblock();

  return {
    find: function () {
      if (this.unblock) this.unblock();

      return Flows.find({}, {
            fields: {
                'id': 1,
                'flowData.title': 1
            }
        });
    },
  };
});

// Publish contradictions, for the tabular
Meteor.publishComposite("tabular_contradictions", function (tableName, ids, fields) {
  check(tableName, String);
  check(ids, Array);
  check(fields, Match.Optional(Object));

  if (this.unblock) this.unblock();

  return {
    find: function () {
      if (this.unblock) this.unblock();

      return Contradictions.find({}, {
            fields: {
                'id': 1,
                'contradictionData.title': 1
            }
        });
    },
  };
});

// Publish discussions, for the tabular
Meteor.publishComposite("tabular_discussions", function (tableName, ids, fields) {
  check(tableName, String);
  check(ids, Array);
  check(fields, Match.Optional(Object));

  if (this.unblock) this.unblock();

  return {
    find: function () {
      if (this.unblock) this.unblock();

      return Discussions.find({}, {
            fields: {
                'id': 1,
                'attachedToDescription': 1,
                'numberOfComments': 1,
                'icon': 1
            }
        });
    },
  };
});

// Publish settings for the whole app
Meteor.publish('settings', function () {
  return Settings.find();
});

// Publish activities for the whole app
Meteor.publish('activities', function() {
    return Activities.find();
});

// Publish activity elements for the whole app
Meteor.publish('activityelements', function() {
    return ActivityElements.find();
});

// Publish flows for the whole app
Meteor.publish('flows', function() {
    return Flows.find();
});

// Publish contradictions for the whole app
Meteor.publish('contradictions', function() {
    return Contradictions.find();
});

// Publish discussions for the whole app
Meteor.publish('discussions', function() {
    return Discussions.find();
});

// Publish projectsstats for the whole app
Meteor.publish('projectstats', function() {
    return ProjectStats.find();
});

// Autocomplete searches, as mizzao:autocomplete builds them:
// selector { <field>: { $regex, $options } } and options { limit, sort }.
// Only a search on the given field is accepted, the limit is capped and only
// the given fields are published: the client must not choose the selector or
// the fields (e.g. users' emails or services).
var autocompleteCursor = function(collection, selector, options, field, fields) {
  var search = {};
  search[field] = {
    $regex: Match.Where(r => typeof r === 'string' && r.length <= 100),
    $options: Match.Optional(String)
  };
  check(selector, search);
  check(options, Match.Optional(Match.ObjectIncluding({ limit: Match.Optional(Match.Integer) })));
  var limit = Math.min(Math.max((options && options.limit) || 8, 1), 20);
  var query = {};
  query[field] = { $regex: selector[field].$regex, $options: 'i' };
  var sort = {};
  sort[field] = 1;
  return collection.find(query, { fields: fields, sort: sort, limit: limit });
};

// Publish projects for autocomplete forms
Meteor.publish("autocompleteProjects", function(selector, options) {
  Autocomplete.publishCursor(autocompleteCursor(Projects, selector, options,
    'title', { 'title': 1 }), this);
  this.ready();
});

// Publish users for autocomplete forms
Meteor.publish("autocompleteUsers", function(selector, options) {
  Autocomplete.publishCursor(autocompleteCursor(Meteor.users, selector, options,
    'username', { 'username': 1, 'profile.firstName': 1, 'profile.lastName': 1 }), this);
  this.ready();
});

// Publish activities for autocomplete forms
Meteor.publish("autocompleteActivities", function(selector, options) {
  Autocomplete.publishCursor(autocompleteCursor(Activities, selector, options,
    'activityData.title', { 'projectId': 1, 'activityData.title': 1 }), this);
  this.ready();
});

// Publish activity elements for autocomplete forms
Meteor.publish("autocompleteActivityElements", function(selector, options) {
  Autocomplete.publishCursor(autocompleteCursor(ActivityElements, selector, options,
    'activityElementData.title', { 'projectId': 1, 'activityElementData.title': 1 }), this);
  this.ready();
});

// Publish invited users to projects
Meteor.publish("invitedUsersToProjects", function(selector, options) {
  return InvitedUsersToProjects.find();
});
