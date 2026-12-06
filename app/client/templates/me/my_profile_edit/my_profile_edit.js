/*****************************************************************************/
/* MyProfileEdit: Event Handlers */
/*****************************************************************************/

// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";
import { saveProfileField, showProfileError } from '../../../lib/save_profile_field.js';

Template.MyProfileEdit.events({
    'click #confirm': function(event) {
        event.preventDefault();
        var newFirstName = $('#new-firstname').val();
        var newLastName = $('#new-lastname').val();
        var newEmail = $('#new-email').val();
        var newBio = $('#new-bio').val();
        var user = Meteor.user();

        // Validate and save new data, with the same methods as the admin's
        // dialog (the server checks the e-mail); each notice when the server
        // has answered
        if ((newFirstName) && (newFirstName != user.profile.firstName)) {
            saveProfileField('updateUserFirstName', user._id, newFirstName,
                'Your name was successfully updated.',
                'Your name could not be updated:');
        }

        if ((newLastName) && (newLastName != user.profile.lastName)) {
            saveProfileField('updateUserLastName', user._id, newLastName,
                'Your surname was successfully updated.',
                'Your surname could not be updated:');
        }

        if ((newBio) && (newBio != user.profile.bio)) {
            saveProfileField('updateUserBio', user._id, newBio,
                'Your bio was successfully updated.',
                'Your bio could not be updated:');
        }

        if ((newEmail) && (newEmail != user.emails[0].address)) {
            if (validateEmail(newEmail)) {
                saveProfileField('updateUserEmail', user._id, newEmail,
                    'Your e-mail was successfully updated.',
                    'Your e-mail could not be updated:');
            } else {
                showProfileError('There was a problem with your e-mail.');
            }
        }
    }
});

/*****************************************************************************/
/* MyProfileEdit: Helpers */
/*****************************************************************************/
Template.MyProfileEdit.helpers({
    currentUserData: function() {
        return Meteor.user();
    }
});

/*****************************************************************************/
/* MyProfileEdit: Lifecycle Hooks */
/*****************************************************************************/
Template.MyProfileEdit.onCreated(function() {});

Template.MyProfileEdit.onRendered(function() {});

Template.MyProfileEdit.onDestroyed(function() {});
