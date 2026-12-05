// Manage roles

// Choose roles for new users
newUserRole = async function(userId, info) {
    try {
        if (await Meteor.users.find().countAsync() === 1) {
            // First user is admin
            await Roles.addUsersToRolesAsync(userId, 'admin');
        } else {
            // Everybody else gets the default role
            await Roles.addUsersToRolesAsync(userId, 'default');
        }
    } catch (error) {
        console.log(`Could not set the role of the new user ${userId}:`, error);
    }
};

// Configure the hook for new users
AccountsTemplates.configure({
    // Hooks
    postSignUpHook: newUserRole,
});
