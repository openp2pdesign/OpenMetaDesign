// Puts the product's brand (imports/product/brand.js) in the head of every
// page, on the server: the title, the description and the brand's other
// head tags (favicons...). client/head.html has the rest of the head.
import { WebAppInternals } from 'meteor/webapp';
import { brand } from '../lib/product.js';

const escape = function(text) {
    return String(text).replace(/[&<>"']/g, function(c) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c];
    });
};

const brandHead = [
    '<meta name="description" content="' + escape(brand.description) + '">',
    '<title>' + escape(brand.title) + '</title>'
].concat(brand.headTags).join('\n');

WebAppInternals.registerBoilerplateDataCallback('platform-brand', function(request, data) {
    data.dynamicHead = (data.dynamicHead || '') + brandHead + '\n';
});
