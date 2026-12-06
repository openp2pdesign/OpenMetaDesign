// The app's settings: one document, with one string per settings field.
// The fields are declared: the platform's here (TOS, privacy), the product's
// in its both.js (defineProduct's settingsFields). lib/product.js joins them
// and attaches the schema. The document stays flat ({ _id, TOS, privacy,
// <product's keys> }), so data written before the fields were declared still
// works.
// - Public fields (secret: false) go to every client ('settings'
//   publication), secret ones only to admins ('adminSettings').
// - Only the admin-only method updateSettings(values) writes them: client
//   writes are denied (no allow rules).
import { Mongo } from 'meteor/mongo';
import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';

export const Settings = new Mongo.Collection('settings');

// The platform's own fields. label: an i18n key; type: text or textarea.
export const platformSettingsFields = [{
    key: 'TOS',
    label: 'settings_tos',
    type: 'textarea',
    secret: false
}, {
    key: 'privacy',
    label: 'settings_privacy',
    type: 'textarea',
    secret: false
}];

// The schema of the settings document for these fields: each one an
// optional string (a field declared later is simply absent from older
// documents)
export const settingsSchema = function(fields) {
    const schema = {};
    fields.forEach(function(field) {
        schema[field.key] = {
            type: String,
            optional: true
        };
    });
    return new SimpleSchema(schema);
};
