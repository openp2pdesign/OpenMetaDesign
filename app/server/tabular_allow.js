import { TabularTables } from '../lib/tabular.js';
import { isAdmin } from './lib/admin_ids.js';

// The users table is for admins only. Set here, on the server only,
// because the check reads server-side data (see server/lib/admin_ids.js).
TabularTables.Users.allow = function(userId) {
    return isAdmin(userId);
};
