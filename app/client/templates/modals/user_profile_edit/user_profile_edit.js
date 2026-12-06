/*****************************************************************************/
/* UserProfileEdit: Event Handlers */
/*****************************************************************************/

// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";
import { saveProfileField, showProfileError } from '../../../lib/save_profile_field.js';

Template.UserProfileEdit.events({
    'click #confirm': function(event) {
        event.preventDefault();
        var newFirstName = $('#new-firstname').val();
        var newLastName = $('#new-lastname').val();
        var newEmail = $('#new-email').val();
        var newBio = $('#new-bio').val();
        // Compare with the edited user's values, not the logged-in admin's
        var profile = this.profile || {};
        var email = (this.emails && this.emails[0]) ? this.emails[0].address : undefined;

        // Validate and save new data (each notice when the server has answered)
        if ((newFirstName) && (newFirstName != profile.firstName)) {
            saveProfileField('updateUserFirstName', this._id, newFirstName,
                'The name of the user was successfully updated.',
                'The name of the user could not be updated:');
        }

        if ((newLastName) && (newLastName != profile.lastName)) {
            saveProfileField('updateUserLastName', this._id, newLastName,
                'The surname of the user was successfully updated.',
                'The surname of the user could not be updated:');
        }

        if ((newBio) && (newBio != profile.bio)) {
            saveProfileField('updateUserBio', this._id, newBio,
                'The bio of the user was successfully updated.',
                'The bio of the user could not be updated:');
        }

        if ((newEmail) && (newEmail != email)) {
            if (validateEmail(newEmail)) {
                saveProfileField('updateUserEmail', this._id, newEmail,
                    'The e-mail of the user was successfully updated.',
                    'The e-mail of the user could not be updated:');
            } else {
                showProfileError('There was a problem with the e-mail.');
            }
        }
    }
});

/*****************************************************************************/
/* UserProfileEdit: Helpers */
/*****************************************************************************/
Template.UserProfileEdit.helpers({
    data: function() {
        return this;
    }
});

/*****************************************************************************/
/* UserProfileEdit: Lifecycle Hooks */
/*****************************************************************************/
Template.UserProfileEdit.onCreated(function() {});

Template.UserProfileEdit.onRendered(function() {});

Template.UserProfileEdit.onDestroyed(function() {});
