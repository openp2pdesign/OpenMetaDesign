// All collections of the app. Writes from the client are denied: every change
// goes through the server methods in server/methods.js
import { Mongo } from 'meteor/mongo';

export const Projects = new Mongo.Collection('projects');
export const Activities = new Mongo.Collection('activities');
export const ActivityElements = new Mongo.Collection('activityelements');
export const Flows = new Mongo.Collection('flows');
export const Contradictions = new Mongo.Collection('contradictions');
export const Discussions = new Mongo.Collection('discussions');
export const Settings = new Mongo.Collection('settings');
export const ProjectStats = new Mongo.Collection('projectstats');
export const EditStats = new Mongo.Collection('editstats');
export const CommentStats = new Mongo.Collection('commentstats');
export const InvitedUsersToProjects = new Mongo.Collection('invited_users_to_projects');

[
  Projects, Activities, ActivityElements, Flows, Contradictions, Discussions,
  Settings, ProjectStats, EditStats, CommentStats, InvitedUsersToProjects,
].forEach((collection) => {
  collection.deny({
    insert: () => true,
    update: () => true,
    remove: () => true,
  });
});
