// Loads the product's client code (imports/product/client.js), and gives the
// project page (client/templates/projects/viz) what the product draws on it:
// its declaration (client.js's defineProduct). Every part of projectPage is
// optional.
import { Template } from 'meteor/templating';
import { i18n } from 'meteor/universe:i18n';
// Before the product: the templates registered so far
import { templateNames, templatesBeforeProduct } from '/imports/platform/template_names.js';
import * as client from '/imports/product/client.js';
import { productDefinition } from '../lib/define_product.js';
import { product as productInfo, settingsFields } from '../lib/product.js';

const definition = productDefinition(client, 'client');
const product = definition.projectPage;
const pages = definition.pages;

// The templates the product registered must start with its prefix
// (product.json): they share one namespace with the platform's
const productTemplates = templateNames().filter(function(name) {
    return !templatesBeforeProduct.includes(name);
});
const unprefixed = productTemplates.filter(function(name) {
    return !name.startsWith(productInfo.prefix);
});
if (unprefixed.length) {
    throw new Error('The product ' + productInfo.name + ' has templates without its prefix ' + productInfo.prefix + ' (product.json): ' + unprefixed.join(', '));
}

// The texts of the product's declaration are i18n keys: each must have an
// English text (a plain text, or a typo, would show nothing)
const hasText = function(key) {
    return typeof i18n.getTranslations(key, 'en') === 'string';
};
const keys = ((product && product.tabs) || []).map(function(tab) {
    return tab.title;
}).concat(settingsFields.map(function(field) {
    return field.label;
}), settingsFields.filter(function(field) {
    return field.link;
}).map(function(field) {
    return field.link.label;
}));
const missing = keys.filter(function(key) {
    return !hasText(key);
});
if (missing.length) {
    throw new Error('The product ' + productInfo.name + ' uses i18n keys that have no English text: ' + missing.join(', ') + ' (tab titles and settings labels are i18n keys)');
}

export const projectPage = Object.assign({
    // Tabs shown with the platform's: { id, title (an i18n key), icon,
    // template, order }
    tabs: [],
    // Template names: the main visualization, and a column next to the
    // description (null: none)
    visualization: null,
    info: null,
    // Event map added to the project page (ProjectsViz)
    events: {},
    // Publications the project page subscribes to
    subscriptions: []
}, product || {});

// The product's own pages, by template name: home (the whole home page) and
// help. Without one, the platform shows a generic page made from the brand.
export const productPages = Object.assign({
    home: null,
    help: null
}, pages || {});
Template.registerHelper('productPages', function() {
    return productPages;
});
