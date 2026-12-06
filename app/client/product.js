// Loads the product's client code (imports/product/client.js), and gives the
// project page (client/templates/projects/viz) what the product draws on it.
// Every part of projectPage is optional.
import { projectPage as product } from '/imports/product/client.js';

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
