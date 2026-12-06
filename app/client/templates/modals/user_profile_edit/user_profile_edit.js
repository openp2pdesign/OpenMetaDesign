/*****************************************************************************/
/* UserProfileEdit: Event Handlers */
/*****************************************************************************/

// Load Pnotify
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
PNotify.prototype.options.styling = "bootstrap3";
PNotify.prototype.options.styling = "fontawesome";

Template.UserProfileEdit.events({
    'click #confirm': function(event) {
        event.preventDefault();
        var newUsername = $('#new-username').val();
        var newFirstName = $('#new-firstname').val();
        var newLastName = $('#new-lastname').val();
        var newEmail = $('#new-email').val();
        var newBio = $('#new-bio').val();
        // Compare with the edited user's values, not the logged-in admin's
        var profile = this.profile || {};
        var email = (this.emails && this.emails[0]) ? this.emails[0].address : undefined;

        // Validate and save new data
        if ((newFirstName) && (newFirstName != profile.firstName)) {
            Meteor.call('updateUserFirstName', this._id, newFirstName);

            var successNotice = new PNotify({
                type: 'success',
                title: 'Success',
                text: 'The name of the user was successfully updated.',
                icon: 'fa fa-user',
                addclass: 'pnotify stack-topright',
                animate: {
                    animate: true,
                    in_class: 'slideInDown',
                    out_class: 'slideOutUp'
                },
                buttons: {
                    closer: true,
                    sticker: false
                }
            });
            successNotice.get().click(function() {
                successNotice.remove();
            });
        }

        if ((newLastName) && (newLastName != profile.lastName)) {
            Meteor.call('updateUserLastName', this._id, newLastName);

            var successNotice = new PNotify({
                type: 'success',
                title: 'Success',
                text: 'The surname of the user was successfully updated.',
                icon: 'fa fa-user',
                addclass: 'pnotify stack-topright',
                animate: {
                    animate: true,
                    in_class: 'slideInDown',
                    out_class: 'slideOutUp'
                },
                buttons: {
                    closer: true,
                    sticker: false
                }
            });
            successNotice.get().click(function() {
                successNotice.remove();
            });
        }

        if ((newBio) && (newBio != profile.bio)) {
            Meteor.call('updateUserBio', this._id, newBio);

            var successNotice = new PNotify({
                type: 'success',
                title: 'Success',
                text: 'The bio of the user was successfully updated.',
                icon: 'fa fa-user',
                addclass: 'pnotify stack-topright',
                animate: {
                    animate: true,
                    in_class: 'slideInDown',
                    out_class: 'slideOutUp'
                },
                buttons: {
                    closer: true,
                    sticker: false
                }
            });
            successNotice.get().click(function() {
                successNotice.remove();
            });
        }

        if ((newEmail) && (newEmail != email)) {
            if (validateEmail(newEmail)) {
                Meteor.call('updateUserEmail', this._id, newEmail);
                var successNotice = new PNotify({
                    type: 'success',
                    title: 'Success',
                    text: 'The e-mail of the user was successfully updated.',
                    icon: 'fa fa-user',
                    addclass: 'pnotify stack-topright',
                    animate: {
                        animate: true,
                        in_class: 'slideInDown',
                        out_class: 'slideOutUp'
                    },
                    buttons: {
                        closer: true,
                        sticker: false
                    }
                });
                successNotice.get().click(function() {
                    successNotice.remove();
                });
            } else {
                var errorNotice = new PNotify({
                    type: 'error',
                    title: 'Error',
                    text: 'There was a problem with the e-mail.',
                    icon: 'fa fa-exclamation-triangle',
                    addclass: 'pnotify stack-topright',
                    animate: {
                        animate: true,
                        in_class: 'slideInDown',
                        out_class: 'slideOutUp'
                    },
                    buttons: {
                        closer: true,
                        sticker: false
                    }
                });
                errorNotice.get().click(function() {
                    errorNotice.remove();
                });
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
