// OpenMetaDesign product: its publications. Each one sends only the documents
// of the projects the user can read (owner, invited, admin), through the
// platform's publishProjectDocuments, which follows changes of access.
import { publishProjectAutocomplete, publishProjectDocuments } from '/imports/platform/api.js';
import { Activities, ActivityElements, Flows, Contradictions } from './both.js';

// Publish the activities of the projects the user can read
Meteor.publish('activities', function() {
    return publishProjectDocuments(this, projectId => [Activities.find({ 'projectId': projectId })]);
});

// Publish the activity elements of the projects the user can read
Meteor.publish('activityelements', function() {
    return publishProjectDocuments(this, projectId => [ActivityElements.find({ 'projectId': projectId })]);
});

// Publish the flows of the projects the user can read
Meteor.publish('flows', function() {
    return publishProjectDocuments(this, projectId => [Flows.find({ 'projectId': projectId })]);
});

// Publish the contradictions of the projects the user can read
Meteor.publish('contradictions', function() {
    return publishProjectDocuments(this, projectId => [Contradictions.find({ 'projectId': projectId })]);
});

// Publish activities for autocomplete forms (among the projects the user can
// read)
Meteor.publish("autocompleteActivities", function(selector, options) {
  return publishProjectAutocomplete(this, Activities, selector, options,
    'activityData.title', { 'projectId': 1, 'activityData.title': 1 });
});
