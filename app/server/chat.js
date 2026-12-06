// The chat's server-side checks (the rest of its configuration is in
// lib/collections/discussions.js). A room is <projectId>-<element>: only the
// project's editors can post in it (server/lib/permissions.js), and the
// message is refused before it is saved. Joining, receipts and views need a
// logged-in user, and usernames and display names come from the server, not
// the client.
import { SimpleChat } from 'meteor/cesarve:simple-chat/config';
import { canEditProject } from './lib/permissions.js';

SimpleChat.configure({
    canPost: function(userId, roomId) {
        return canEditProject(userId, roomId.split("-")[0]);
    },
    requireLogin: true,
    usernameFromUser: true,
    // "firstName lastName" from the profile (as the chat window shows it),
    // or the username if both are empty
    nameFromUser: function(user) {
        var profile = user.profile || {};
        var name = [profile.firstName, profile.lastName].filter(function(part) {
            return typeof part === 'string' && part.trim();
        }).join(' ');
        return name || user.username;
    }
});
