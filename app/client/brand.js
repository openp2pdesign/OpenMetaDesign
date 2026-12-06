// The product's brand (imports/product/brand.js) in templates: {{brand.name}},
// {{brand.logo.small}}...
import { Template } from 'meteor/templating';
import { brand } from '../lib/product.js';

Template.registerHelper('brand', function() {
    return brand;
});
