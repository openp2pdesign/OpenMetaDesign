AdminController = RouteController.extend({

    // A place to put your subscriptions
    // this.subscribe('items');
    // // add the subscription to the waitlist
    // this.subscribe('item', this.params._id).wait();

    subscriptions: function() {},

    // Subscriptions or other things we want to "wait" on. This also
    // automatically uses the loading hook. That's the only difference between
    // this option and the subscriptions option above.
    // return Meteor.subscribe('post', this.params._id);

    waitOn: function() {},

    // A data function that can be used to automatically set the data context for
    // our layout. This function can also be used by hooks and plugins. For
    // example, the "dataNotFound" plugin calls this function to see if it
    // returns a null value, and if so, renders the not found template.
    // return Posts.findOne({_id: this.params._id});

    data: function() {},

    // You can provide any of the hook options

    onRun: function() {
        this.next();
    },
    onRerun: function() {
        this.next();
    },
    // Show the page to only logged in users with admin role
    onBeforeAction: function() {
        var loggedInUser = Meteor.userId(),
            isAdminPath = Router.current().url.indexOf('admin') >= 0;

        // On a page load the user id is known before the login (and the
        // user's role assignments) arrive: wait, this function reruns.
        // Show the loading page meanwhile (iron-router warns "Route
        // dispatch never rendered" if nothing is rendered).
        if (Meteor.loggingIn()) {
            this.render('Loading');
            return;
        }

        if (!!loggedInUser) {
            if (Roles.userIsInRole(loggedInUser, 'admin')) {
                if (!isAdminPath) {
                    Router.go('admin');
                    return;
                }
            } else {
                Router.go('home');
                return;
            }
        } else {
            if (isAdminPath) {
                Router.go('home');
                return;
            }
        }
        this.next();
    },

// The same thing as providing a function as the second parameter. You can
// also provide a string action name here which will be looked up on a Controller
// when the route runs. More on Controllers later. Note, the action function
// is optional. By default a route will render its template, layout and
// regions automatically.
// Example:
//  action: 'myActionFunction'

action: function() {
        this.render();
    },
    onAfterAction: function() {},
    onStop: function() {}
});
