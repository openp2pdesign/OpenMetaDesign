import { Accounts } from 'meteor/accounts-base';
import { normalizeUsername } from '../lib/normalize_username.js';

// Same as Meteor's default (copy the profile), plus the username in
// lowercase without spaces and the e-mail in lowercase, as useraccounts'
// lowercaseUsername did on the server. The forms already send them so;
// this covers accounts created another way (ATCreateUserServer called
// directly, Accounts.createUser).
Accounts.onCreateUser(function(options, user) {
    if (options.profile) {
        user.profile = options.profile;
    }
    if (user.username) {
        user.username = normalizeUsername(user.username);
    }
    if (user.emails) {
        user.emails.forEach(function(email) {
            email.address = email.address.toLowerCase().replace(/\s+/gm, '');
        });
    }
    return user;
});
