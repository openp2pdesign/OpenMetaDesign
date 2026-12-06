// Saves one profile field with its method (updateUserFirstName, ...) and
// shows the notice when the server has answered: success, or the reason it
// refused (e.g. an e-mail already used by another account).
// Used by the profile edit dialogs (/me and the admin's users table).
import { Meteor } from 'meteor/meteor';
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';

const notice = function(type, text) {
    const n = new PNotify({
        type: type,
        title: type === 'success' ? 'Success' : 'Error',
        text: text,
        icon: type === 'success' ? 'fa fa-user' : 'fa fa-exclamation-triangle',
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
    n.get().click(function() {
        n.remove();
    });
};

export const showProfileError = function(text) {
    notice('error', text);
};

export const saveProfileField = function(method, userId, value, successText, errorText) {
    Meteor.call(method, userId, value, function(error) {
        if (error) {
            notice('error', errorText + ' ' + (error.reason || error.message));
        } else {
            notice('success', successText);
        }
    });
};
