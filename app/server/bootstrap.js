import { Settings } from '../lib/collections/settings.js';

Meteor.startup(async function() {
    // Insert a default settings if not present
    if (await Settings.find().countAsync() === 0) {
        await Settings.insertAsync({
            GoogleMapsAPIkey: "...",
            TOS: '...',
            privacy: '...'
        });
    }
});
