// The names of the Blaze templates registered so far. client/product.js
// imports this module just before the product's client.js: the templates
// registered in between are the product's, and must start with its prefix
// (product.json). In imports/, so that it is evaluated only then.
import { Template } from 'meteor/templating';

export const templateNames = function() {
    return Object.keys(Template).filter(function(name) {
        return Template[name] instanceof Template;
    });
};

export const templatesBeforeProduct = templateNames();
