// The project of the current project page (client/templates/projects/viz),
// for the platform's templates and the product's (currentProject() and
// currentProjectId() in imports/platform/api.js). Reactive; undefined
// outside a project page.
import { ReactiveVar } from 'meteor/reactive-var';
import { Projects } from '/lib/collections/projects.js';

const currentId = new ReactiveVar(undefined);

// Called by the project page when its project changes, and with undefined
// when it is closed
export const setCurrentProject = function(projectId) {
    currentId.set(projectId || undefined);
};

// The id of the current page's project
export const currentProjectId = function() {
    return currentId.get();
};

// The current page's project document (reactive, like Projects.findOne)
export const currentProject = function() {
    const projectId = currentId.get();
    return projectId ? Projects.findOne({
        '_id': projectId
    }) : undefined;
};
