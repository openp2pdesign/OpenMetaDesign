// OpenMetaDesign product: its publications
import { autocompleteCursor } from '/imports/platform/api.js';
import { Activities, ActivityElements, Flows, Contradictions } from './both.js';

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

// Publish activities for autocomplete forms
Meteor.publish("autocompleteActivities", function(selector, options) {
  return autocompleteCursor(Activities, selector, options,
    'activityData.title', { 'projectId': 1, 'activityData.title': 1 });
});
