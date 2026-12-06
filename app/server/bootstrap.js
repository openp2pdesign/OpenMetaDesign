import { Settings } from '../lib/collections/settings.js';
import { settingsFields } from '../lib/product.js';

Meteor.startup(async function() {
    // Insert a default settings document if not present: '...' for every
    // declared field (the platform's and the product's)
    if (await Settings.find().countAsync() === 0) {
        const defaults = {};
        settingsFields.forEach(function(field) {
            defaults[field.key] = '...';
        });
        await Settings.insertAsync(defaults);
    }
});
