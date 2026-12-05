import Tribute from 'tributejs';

/*****************************************************************************/
/* DiscussionInput: Event Handlers */
/*****************************************************************************/
Template.DiscussionInput.events({
});

/*****************************************************************************/
/* DiscussionInput: Helpers */
/*****************************************************************************/
Template.DiscussionInput.helpers({
});

/*****************************************************************************/
/* DiscussionInput: Lifecycle Hooks */
/*****************************************************************************/
Template.DiscussionInput.onCreated(function () {
});

Template.DiscussionInput.onRendered(function () {
    // @-mention of users in the chat input (simple-chat reads #simple-chat-message).
    // While the menu is open, Tribute handles Enter (picks the entry) and stops it,
    // so simple-chat's Enter-to-send only runs when the menu is closed.
    var latest = null;
    this.tribute = new Tribute({
        trigger: '@',
        lookup: 'username',
        fillAttr: 'username',
        menuItemLimit: 8,
        // Same classes as the old mizzao:autocomplete menu (styled in discussion_input.css)
        containerClass: '-autocomplete-container',
        itemClass: '-autocomplete-item',
        selectClass: 'selected',
        values: function(text, cb) {
            latest = text;
            Meteor.call('autocompleteUsernames', text, function(error, users) {
                // Ignore answers to older keystrokes
                if (text !== latest) return;
                cb(error ? [] : users);
            });
        },
        menuItemTemplate: function(item) {
            return Blaze.toHTMLWithData(Template.UserPill, { username: item.original.username });
        },
        noMatchTemplate: function() {
            return Blaze.toHTML(Template.NotFoundPill);
        },
        selectTemplate: function(item) {
            return item ? '@' + item.original.username : '';
        }
    });
    this.input = this.find('#simple-chat-message');
    this.tribute.attach(this.input);
});

Template.DiscussionInput.onDestroyed(function () {
    if (this.tribute) {
        this.tribute.detach(this.input);
        // Tribute adds its menu to <body>: remove it with the input
        if (this.tribute.menu) {
            this.tribute.menu.remove();
        }
    }
});
