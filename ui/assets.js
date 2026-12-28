// {{omdAsset 'flow_label.svg'}}: the address of a file of OMD's public/
// (paths.js). Imported by client.js before the templates that use it.
import { Template } from 'meteor/templating';
import { asset } from '../paths.js';

Template.registerHelper('omdAsset', asset);
