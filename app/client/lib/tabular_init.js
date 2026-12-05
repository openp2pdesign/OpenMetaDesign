// aldeed:tabular 3 sets up its table template only when the app calls
// Tabular.init(). DataTables 1.x (datatables.net-bs, loaded in the admin and
// list templates) is used through jQuery, so no DataTable is passed.
import Tabular from 'meteor/aldeed:tabular';

Tabular.init();
