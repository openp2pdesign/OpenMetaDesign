import { Meteor } from 'meteor/meteor';
import {
  Projects,
  Discussions,
  Settings,
  ProjectStats,
  InvitedUsersToProjects,
} from '../lib/collections/index.js';
import { isAdmin } from './lib.js';

// Light version of the projects, for the list of projects
Meteor.publish('projectsList', function () {
  if (!this.userId) return this.ready();
  return Projects.find({}, {
    fields: {
      title: 1,
      description: 1,
      license: 1,
      createdBy: 1,
      createdByID: 1,
      createdAt: 1,
      lastUpdatedAt: 1,
      lastUpdatedBy: 1,
      activitiesCount: 1,
      versionsCount: 1,
      users: 1,
    },
  });
});

// One full project, with its discussions, stats and invited users
Meteor.publish('project', function (projectId) {
  if (!this.userId || typeof projectId !== 'string') return this.ready();
  return [
    Projects.find({ _id: projectId }),
    Discussions.find({ projectId }),
    ProjectStats.find({ projectId }),
    InvitedUsersToProjects.find({ projectId }),
  ];
});

Meteor.publish('invitedUsersToProjects', function () {
  if (!this.userId) return this.ready();
  return InvitedUsersToProjects.find({ 'users.userId': this.userId });
});

// Usernames, for the form that invites users to a project
Meteor.publish('usernames', function () {
  if (!this.userId) return this.ready();
  return Meteor.users.find({}, { fields: { username: 1 } });
});

// Terms of service and privacy policy are public. The Google Maps key
// only for logged-in users.
Meteor.publish('settings', function () {
  const fields = this.userId
    ? { TOS: 1, privacy: 1, GoogleMapsAPIkey: 1 }
    : { TOS: 1, privacy: 1 };
  return Settings.find({}, { fields });
});

Meteor.publish('allUsersAdmin', async function () {
  if (!this.userId || !(await isAdmin(this.userId))) return this.ready();
  return Meteor.users.find({}, {
    fields: { username: 1, emails: 1, profile: 1, createdAt: 1 },
  });
});

// Role assignments of the current user, so the client knows if it is an admin
Meteor.publish(null, function () {
  if (!this.userId) return this.ready();
  return Meteor.roleAssignment.find({ 'user._id': this.userId });
});

// Role assignments of everybody, for the admin page
Meteor.publish('allRoleAssignments', async function () {
  if (!this.userId || !(await isAdmin(this.userId))) return this.ready();
  return Meteor.roleAssignment.find({});
});
