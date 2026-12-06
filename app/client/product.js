// Loads the product's client code (imports/product/client.js), and gives the
// project page (client/templates/projects/viz) what the product draws on it:
// its declaration (client.js's defineProduct). Every part of projectPage is
// optional.
import { Template } from 'meteor/templating';
import * as client from '/imports/product/client.js';
import { productDefinition } from '../lib/define_product.js';

const definition = productDefinition(client, 'client');
const product = definition.projectPage;
const pages = definition.pages;

export const projectPage = Object.assign({
    // Tabs shown with the platform's: { id, title, icon, template, order }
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
