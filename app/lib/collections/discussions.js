import { Mongo } from 'meteor/mongo';
import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';
import { SimpleChat } from 'meteor/cesarve:simple-chat/config'
import { CommentSchema } from './projects';
import { DiscussionSchema } from './projects';

SimpleSchema.debug = true;


// Collection of Discussions
export const Discussions = new Mongo.Collection('discussions');


if (Meteor.isServer) {
  Discussions.allow({
    insert: function (userId, doc) {
      return false;
    },

    update: function (userId, doc, fieldNames, modifier) {
      return false;
    },

    remove: function (userId, doc) {
      return false;
    }
  });

  Discussions.deny({
    insert: function (userId, doc) {
      return true;
    },

    update: function (userId, doc, fieldNames, modifier) {
      return true;
    },

    remove: function (userId, doc) {
      return true;
    }
  });
}



// Attach the DiscussionSchema to the Discussion collection
Discussions.attachSchema(DiscussionSchema);

// Configure Simple Chat
SimpleChat.configure ({
    beep: true,
    showViewed: true,
    showReceived: true,
    showJoined: false,
    publishChats: function (roomId, limit) {
        return true;
    },
    // Anonymous users can't send messages. (Only a synchronous check fits
    // here: whether the user can edit the project is checked on the server
    // by canPost, see server/chat.js, before the message is saved.)
    allow: function (message, roomId, username, avatar, name) {
        return !!this.userId;
    },
    onNewMessage: function(msg) {
        // Format a message as a comment
        var newComment = {
            "commentId": msg._id,
            "body": msg.message,
            "createdBy": msg.username,
            "createdByID": msg.userId,
            "createdAt": msg.date
        }
        // Save the comment into the discussion. Returned, so simple-chat
        // waits for it (on Meteor 3 Meteor.call doesn't wait on the server):
        // messages are then saved one after the other, as before.
        return Meteor.callAsync('updateDiscussion', msg.roomId, newComment);
    },
});
