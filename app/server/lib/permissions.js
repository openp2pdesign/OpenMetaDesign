// Who may call which method. Each check throws Meteor.Error('not-authorized')
// and is called first in the method, with the method's this.userId.
//
// - Anonymous users can call no method except the account ones.
// - Create a project: any logged-in user.
// - Edit a project: an admin, its owner (project.createdByID) or a user
//   invited to it (its InvitedUsersToProjects document). project.users is
//   only the history of who edited it: it gives no rights.
// - Delete a project, change who is invited: its owner or an admin.
// - Admin methods: admins only. A user's profile: the user or an admin.
import { Projects } from '../../lib/collections/projects.js';
import { InvitedUsersToProjects } from '../../lib/collections/invited_users_to_projects.js';

const notAuthorized = function(message) {
    return new Meteor.Error('not-authorized', message);
};

const isAdmin = async function(userId) {
    return !!userId && await Roles.userIsInRoleAsync(userId, 'admin');
};

// Throws unless a user is logged in.
export const requireLoggedIn = function(userId) {
    if (!userId) {
        throw notAuthorized('You must be logged in.');
    }
};

// Throws unless the user calling the method is an admin.
export const requireAdmin = async function(userId) {
    if (!userId || !await Roles.userIsInRoleAsync(userId, 'admin')) {
        throw notAuthorized('Only admins can do this.');
    }
};

// Throws unless the user calling the method is the user to change, or an admin.
export const requireSelfOrAdmin = async function(userId, targetUserId) {
    if (!userId || (userId !== targetUserId && !await Roles.userIsInRoleAsync(userId, 'admin'))) {
        throw notAuthorized('You can only change your own profile.');
    }
};

// The owner of the project, or undefined if there is no such project
const projectOwner = async function(projectId) {
    const project = await Projects.findOneAsync({
        '_id': projectId
    }, {
        fields: {
            'createdByID': 1
        }
    });
    return project ? project.createdByID : undefined;
};

// Whether the user can edit the project: admin, owner or invited.
export const canEditProject = async function(userId, projectId) {
    if (!userId || typeof projectId !== 'string') {
        return false;
    }
    if (await isAdmin(userId)) {
        return true;
    }
    if (await projectOwner(projectId) === userId) {
        return true;
    }
    const invited = await InvitedUsersToProjects.findOneAsync({
        'projectId': projectId,
        'users.userId': userId
    }, {
        fields: {
            '_id': 1
        }
    });
    return !!invited;
};

// Throws unless the user can edit the project.
export const requireProjectEditor = async function(userId, projectId) {
    requireLoggedIn(userId);
    if (!await canEditProject(userId, projectId)) {
        throw notAuthorized('You cannot edit this project.');
    }
};

// Throws unless the user is the project's owner or an admin.
export const requireProjectOwnerOrAdmin = async function(userId, projectId) {
    requireLoggedIn(userId);
    if (typeof projectId === 'string' && (await isAdmin(userId) || await projectOwner(projectId) === userId)) {
        return;
    }
    throw notAuthorized('Only the owner of this project or an admin can do this.');
};
