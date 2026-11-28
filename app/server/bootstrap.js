import { Meteor } from 'meteor/meteor';
import { Settings } from '../lib/collections/index.js';

Meteor.startup(async () => {
  if ((await Settings.find().countAsync()) === 0) {
    await Settings.insertAsync({
      GoogleMapsAPIkey: '',
      TOS: '<p>The Terms of Service have not been written yet. An administrator can edit them in the Admin page.</p>',
      privacy: '<p>The Privacy Policy has not been written yet. An administrator can edit it in the Admin page.</p>',
    });
  }
});
