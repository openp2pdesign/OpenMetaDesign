// What the user did to a view that code draws (the timeline's and the map's
// zoom and position), remembered while the project is open: the platform's
// shell takes a view out of the page when another one is shown.
//   keepView('timeline', state); keptView('timeline')
import { Tracker } from 'meteor/tracker';
import { currentProjectId } from '/imports/platform/api.js';

let kept = {};

// Another project, or the page closed: forgotten
Tracker.autorun(function() {
    currentProjectId();
    kept = {};
});

export const keepView = function(view, state) {
    kept[view] = state;
};

export const keptView = view => kept[view];
