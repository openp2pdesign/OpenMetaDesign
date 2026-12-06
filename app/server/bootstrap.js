import { Settings, platformSettingsFields } from '../lib/collections/settings.js';

Meteor.startup(async function() {
    // Insert a default settings document if not present: '...' for the
    // platform's fields (terms of service, privacy policy), as before; the
    // product's fields stay empty until an admin sets them
    if (await Settings.find().countAsync() === 0) {
        const defaults = {};
        platformSettingsFields.forEach(function(field) {
            defaults[field.key] = '...';
        });
        await Settings.insertAsync(defaults);
    }
});
