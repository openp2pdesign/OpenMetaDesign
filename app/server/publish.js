import { Projects } from '../lib/collections/projects.js';
import { Settings } from '../lib/collections/settings.js';
import { Discussions } from '../lib/collections/discussions.js';
import { ProjectStats } from '../lib/collections/projectstats.js';
import { InvitedUsersToProjects } from '../lib/collections/invited_users_to_projects.js';
import { autocompleteCursor } from './lib/autocomplete.js';
import { settingsFields } from '../lib/product.js';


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
// publish them), for Roles.userIsInRole (client) and {{#if isInRole 'admin'}}.
Meteor.publish(null, function () {
    if (this.userId) {
        return Meteor.roleAssignment.find({ 'user._id': this.userId });
    }
    this.ready();
});

// Users with their e-mails and all role assignments, for the users table of
// the admin page (its Roles column and Make / Remove Admin button): admins
// only.
Meteor.publish("adminUsers", async function () {
  if (!this.userId || !await Roles.userIsInRoleAsync(this.userId, 'admin')) {
    this.ready();
    return;
  }
  return [
    Meteor.users.find({}, {
      fields: {
        'emails': 1,
        'username': 1,
        'profile.firstName': 1,
        'profile.lastName': 1,
        'profile.bio': 1
      }
    }),
    Meteor.roleAssignment.find({})
  ];
});

// The settings fields (lib/product.js), by who receives them: only the
// declared ones (a field stored but not declared, e.g. another product's,
// goes to no one)
const settingsProjection = function(secret) {
  const fields = {};
  settingsFields.filter(field => field.secret === secret).forEach(function(field) {
    fields[field.key] = 1;
  });
  return fields;
};

// The public settings, for every client (also logged out: the terms of
// service and privacy pages)
Meteor.publish('settings', function () {
  return Settings.find({}, { fields: settingsProjection(false) });
});

// The secret settings (e.g. an API key), for admins only (the Admin page)
Meteor.publish('adminSettings', async function () {
  const secret = settingsProjection(true);
  if (!this.userId || !await Roles.userIsInRoleAsync(this.userId, 'admin') || Object.keys(secret).length === 0) {
    this.ready();
    return;
  }
  return Settings.find({}, { fields: secret });
});

// Publish discussions for the whole app
Meteor.publish('discussions', function() {
    return Discussions.find();
});

// Publish projectsstats for the whole app
Meteor.publish('projectstats', function() {
    return ProjectStats.find();
});

// Publish projects for autocomplete forms
Meteor.publish("autocompleteProjects", function(selector, options) {
  return autocompleteCursor(Projects, selector, options,
    'title', { 'title': 1 });
});

// Publish users for autocomplete forms
Meteor.publish("autocompleteUsers", function(selector, options) {
  return autocompleteCursor(Meteor.users, selector, options,
    'username', { 'username': 1, 'profile.firstName': 1, 'profile.lastName': 1 });
});

// Publish invited users to projects
Meteor.publish("invitedUsersToProjects", function(selector, options) {
  return InvitedUsersToProjects.find();
});
