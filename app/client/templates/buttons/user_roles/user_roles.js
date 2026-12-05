/*****************************************************************************/
/* UserRoles: the Roles column of the users table */
/*****************************************************************************/
Template.UserRoles.helpers({
    // Same text the column showed when roles were an array on the user: "admin"
    roles: function () {
        return Roles.getRolesForUser(this._id).join(',');
    }
});
