import { normalizeUsername } from './normalize_username.js';

AccountsTemplates.addFields([{
    _id: 'username',
    type: 'text',
    displayName: "Username",
    required: true,
    // Lowercase, no spaces (see lib/normalize_username.js).
    transform: normalizeUsername,
    func: function(value) {
        if (Meteor.isClient) {
            var self = this;
            Meteor.call("userExists", value, function(err, userExists) {
                if (!userExists)
                    self.setSuccess();
                else
                    self.setError(userExists);
                self.setValidating(false);
            });
            return;
        }
        // Server: useraccounts validates fields synchronously, and from
        // Meteor 3 on the server can only read the database asynchronously
        // (Meteor.call returns a Promise here, which would count as an
        // error). Accounts.createUser rejects a username that already
        // exists ("Username already exists."), so nothing to check here.
        if (Meteor.isServer) {
            return false;
        }
    }
}, {
    // useraccounts' default sign-in field, plus the same transform, so
    // "Tester 1" signs in as tester1 as before.
    _id: 'username_and_email',
    type: 'text',
    displayName: 'usernameOrEmail',
    placeholder: 'usernameOrEmail',
    required: true,
    transform: normalizeUsername
}, {
    _id: 'firstName',
    type: 'text',
    displayName: "Name",
    required: true
}, {
    _id: 'lastName',
    type: 'text',
    displayName: "Surname",
    required: true
}, {
    _id: 'bio',
    type: 'text',
    displayName: "Bio"
}, {
    _id: 'avatar',
    type: 'text',
    displayName: "Avatar",
    type: 'hidden'
}, {
    _id: 'avatar_large',
    type: 'text',
    displayName: "Avatar (large image)",
    type: 'hidden'
}]);

var onSubmitFunc = function(error, state) {
  if (!error) {
    if (state === "signIn") {
      // Successfully logged in
      // ...
    }
    if (state === "signUp") {
      // Successfully registered
      // Add the avatar as a Gravatar from the main e-mail
      var avatarUrl = Gravatar.imageUrl(Meteor.user().emails[0].address, {
          size: 34,
          default: 'identicon'
      });
      var avatarUrlLarge = Gravatar.imageUrl(Meteor.user().emails[0].address, {
          size: 200,
          default: 'identicon'
      });
      // Update the user information
      Meteor.users.update({
          _id: Meteor.user()._id
      }, {
          $set: {
              "profile.avatar": avatarUrl,
              "profile.avatar_large": avatarUrlLarge,
          }
      });
    }
  }
};


AccountsTemplates.configure({
    // Behavior
    confirmPassword: true,
    enablePasswordChange: true,
    forbidClientAccountCreation: false,
    overrideLoginErrors: true,
    sendVerificationEmail: false,
    // Off: on useraccounts:core 1.17 it crashes the sign-in and sign-up
    // forms. The app normalizes usernames itself (lib/normalize_username.js).
    lowercaseUsername: false,
    focusFirstInput: true,

    // Appearance
    showAddRemoveServices: false,
    showForgotPasswordLink: true,
    showLabels: true,
    showPlaceholders: true,
    showResendVerificationEmailLink: false,

    // Client-side Validation
    continuousValidation: false,
    negativeFeedback: false,
    negativeValidation: true,
    positiveValidation: true,
    positiveFeedback: true,
    showValidating: true,

    // On Submit Function
    onSubmitHook: onSubmitFunc,

    // Privacy Policy and Terms of Use
    privacyUrl: 'privacy',
    termsUrl: 'tos',

    // Redirects
    homeRoutePath: '/',
    redirectTimeout: 4000,

    // Texts
    texts: {
        button: {
            signUp: "Register Now!"
        },
        socialSignUp: "Register",
        socialIcons: {
            "meteor-developer": "fa fa-rocket"
        },
        title: {
            forgotPwd: "Recover Your Password",
            signIn: "",
            signUp: ""
        },
    },
});

// Enable user editing
// (userId is the user making the change, doc the user being changed)
Meteor.users.allow({
    // Users can update only their own profile, unless they are admin; nobody
    // can change other fields from the client (services, ...; e-mails go
    // through the updateUserEmail method, which checks them)
    // Async: on the server, alanning:roles 4 reads roles asynchronously
    // (allow-deny waits for the result).
    update: async function(userId, doc, fieldNames, modifier) {
        var editableFields = fieldNames.every(function(field) {
            return field === 'profile';
        });
        return !!userId && editableFields &&
            (userId === doc._id || await Roles.userIsInRoleAsync(userId, ['admin']));
    },
    // Users can delete only their own account, unless they are admin
    remove: async function(userId, doc) {
        return !!userId &&
            (userId === doc._id || await Roles.userIsInRoleAsync(userId, ['admin']));
    }
});
