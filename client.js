// OpenMetaDesign product, client: its templates, helpers, visualizations
// and routes. Imported by the platform's client/product.js.
import { defineProduct } from '/imports/platform/api.js';
import './both.js';
// The addresses of its images, for its templates
import './ui/assets.js';
import './ui/brand.css';
import './ui/pages/about.html';
import './ui/pages/about.css';
import './ui/pages/home.html';
import './ui/pages/help.html';
// The product's implicit globals, before its templates' code
import './ui/globals.js';

// Buttons
import './ui/buttons/activities_buttons/activities_buttons.html';
import './ui/buttons/activities_buttons/activities_buttons.css';
import './ui/buttons/activities_buttons/activities_buttons.js';
import './ui/buttons/contradiction_buttons/contradiction_buttons.html';
import './ui/buttons/contradiction_buttons/contradiction_buttons.css';
import './ui/buttons/contradiction_buttons/contradiction_buttons.js';
import './ui/buttons/flow_buttons/flow_buttons.html';
import './ui/buttons/flow_buttons/flow_buttons.css';
import './ui/buttons/flow_buttons/flow_buttons.js';

// Tables (they use the buttons' templates)
import './ui/tables.js';

// Autocomplete pill
import './ui/autocomplete/activity_pill/activity_pill.html';
import './ui/autocomplete/activity_pill/activity_pill.css';
import './ui/autocomplete/activity_pill/activity_pill.js';

// Modals
import './ui/modals/project/activity/activity.html';
import './ui/modals/project/activity/activity.css';
import './ui/modals/project/activity/activity.js';
import './ui/modals/project/activity_delete/activity_delete.html';
import './ui/modals/project/activity_delete/activity_delete.css';
import './ui/modals/project/activity_delete/activity_delete.js';
import './ui/modals/project/activity_discuss/activity_discuss.html';
import './ui/modals/project/activity_discuss/activity_discuss.css';
import './ui/modals/project/activity_discuss/activity_discuss.js';
import './ui/modals/project/activity_edit/activity_edit.html';
import './ui/modals/project/activity_edit/activity_edit.css';
import './ui/modals/project/activity_edit/activity_edit.js';
import './ui/modals/project/activity_help/activity_help.html';
import './ui/modals/project/activity_help/activity_help.css';
import './ui/modals/project/activity_help/activity_help.js';
import './ui/modals/project/activity_location/activity_location.html';
import './ui/modals/project/activity_location/activity_location.css';
import './ui/modals/project/activity_location/activity_location.js';
import './ui/modals/project/activity_view/activity_view.html';
import './ui/modals/project/activity_view/activity_view.css';
import './ui/modals/project/activity_view/activity_view.js';
import './ui/modals/project/activity_where/activity_where.html';
import './ui/modals/project/activity_where/activity_where.css';
import './ui/modals/project/activity_where/activity_where.js';
import './ui/modals/project/contradiction/contradiction.html';
import './ui/modals/project/contradiction/contradiction.css';
import './ui/modals/project/contradiction/contradiction.js';
import './ui/modals/project/contradiction_edit/contradiction_edit.html';
import './ui/modals/project/contradiction_edit/contradiction_edit.css';
import './ui/modals/project/contradiction_edit/contradiction_edit.js';
import './ui/modals/project/contradiction_help/contradiction_help.html';
import './ui/modals/project/contradiction_help/contradiction_help.css';
import './ui/modals/project/contradiction_help/contradiction_help.js';
import './ui/modals/project/contradiction_view/contradiction_view.html';
import './ui/modals/project/contradiction_view/contradiction_view.css';
import './ui/modals/project/contradiction_view/contradiction_view.js';
import './ui/modals/project/flow/flow.html';
import './ui/modals/project/flow/flow.css';
import './ui/modals/project/flow/flow.js';
import './ui/modals/project/flow_edit/flow_edit.html';
import './ui/modals/project/flow_edit/flow_edit.css';
import './ui/modals/project/flow_edit/flow_edit.js';
import './ui/modals/project/flow_help/flow_help.html';
import './ui/modals/project/flow_help/flow_help.css';
import './ui/modals/project/flow_help/flow_help.js';
import './ui/modals/project/flow_view/flow_view.html';
import './ui/modals/project/flow_view/flow_view.css';
import './ui/modals/project/flow_view/flow_view.js';

// Project page: tabs and visualizations
import './ui/projects/activities/activities.html';
import './ui/projects/activities/activities.css';
import './ui/projects/activities/activities.js';
import './ui/projects/flows/flows.html';
import './ui/projects/flows/flows.css';
import './ui/projects/flows/flows.js';
import './ui/projects/contradictions/contradictions.html';
import './ui/projects/contradictions/contradictions.css';
import './ui/projects/contradictions/contradictions.js';
import './ui/projects/viz_locations/viz_locations.html';
import './ui/projects/viz_locations/viz_locations.css';
import './ui/projects/viz_locations/viz_locations.js';
import './ui/projects/viz_visualization/viz_visualization.html';
import './ui/projects/viz_visualization/viz_visualization.css';
import './ui/projects/viz_visualization/viz_visualization.js';
import './ui/projects/project_info/project_info.html';

// What the product draws on the platform's project page
import { projectPage } from './ui/projects/project_page.js';

export default defineProduct({
    projectPage: projectPage,
    // The product's own pages (client/product.js): the home page and the help
    pages: {
        home: 'OmdHome',
        help: 'OmdHelp'
    }
});
