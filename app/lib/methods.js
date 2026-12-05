import { normalizeUsername } from './normalize_username.js';

/*****************************************************************************/
/*  Client and Server Methods */
/*****************************************************************************/

Meteor.methods({
    "userExists": function(username){
              username = normalizeUsername(username);
              // The server reads with findOneAsync (Meteor.call on the
              // server waits for the promise, so lib/accounts.js still gets
              // a boolean); the client stub keeps minimongo's findOne.
              if (Meteor.isServer) {
                  return Meteor.users.findOneAsync({username: username}).then(function(user) {
                      return !!user;
                  });
              }
              return !!Meteor.users.findOne({username: username});
          },

});
