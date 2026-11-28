import { Meteor } from 'meteor/meteor';
import { Accounts } from 'meteor/accounts-base';

// Roles must exist before they can be assigned (alanning:roles v4)
Meteor.startup(async () => {
  await Roles.createRoleAsync('admin', { unlessExists: true });
  await Roles.createRoleAsync('default', { unlessExists: true });
});

// Usernames are lowercase; first name and last name are required
Accounts.onCreateUser((options, user) => {
  const profile = (options && options.profile) || {};
  user.username = String(user.username || '').trim().toLowerCase();
  user.profile = {
    firstName: String(profile.firstName || '').trim().slice(0, 100),
    lastName: String(profile.lastName || '').trim().slice(0, 100),
    bio: '',
  };
  return user;
});

Accounts.validateNewUser((user) => {
  if (!/^[a-z0-9_.-]{3,30}$/.test(user.username)) {
    throw new Meteor.Error(
      'invalid-username',
      'The username must have 3-30 characters: lowercase letters, numbers, dots, dashes or underscores.',
    );
  }
  if (!user.profile.firstName || !user.profile.lastName) {
    throw new Meteor.Error('invalid-name', 'First name and last name are required.');
  }
  return true;
});

// While developing, show the real error reasons (e.g. "Email already exists").
// Set this to true in production, so that nobody can probe which accounts exist.
Accounts.config({ ambiguousErrorMessages: false });

// The first user ever registered becomes administrator; everybody else is a default user
Accounts.onLogin(async ({ user }) => {
  const existing = await Roles.getRolesForUserAsync(user._id);
  if (existing && existing.length > 0) return;
  const userCount = await Meteor.users.find().countAsync();
  await Roles.addUsersToRolesAsync(user._id, [userCount === 1 ? 'admin' : 'default']);
});
