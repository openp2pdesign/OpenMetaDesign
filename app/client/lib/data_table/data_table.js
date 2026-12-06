// {{> dataTable table=Tables.X selector=... class="..."}}: a DataTables
// table (datatables.net-bs5) of the
// documents of a collection already on the client. It replaces
// aldeed:tabular, whose server-side paging this app doesn't need (tables
// of a project's items, of users, of projects); the markup and the
// DataTables options are the ones tabular used, so the tables look and
// work the same.
//
// A table definition (client/lib/tables.js) has:
//   collection, pub (publication to subscribe to, no arguments),
//   columns (DataTables columns; `tmpl` renders a Blaze template with the
//   row's document in the cell), extraFields, and other DataTables options.
// selector: the documents to show; when the attribute is given but not
// yet known (undefined), the table stays empty.
import { Template } from 'meteor/templating';
import { Blaze } from 'meteor/blaze';
import { Tracker } from 'meteor/tracker';
import { $ } from 'meteor/jquery';
import dataTablesBootstrap from 'datatables.net-bs5';

// DataTables with its Bootstrap 5 integration, on the app's jQuery. Its CSS
// stays imported in the list and admin templates, where it always was, so
// the CSS order is unchanged.
dataTablesBootstrap(window, $);

// Sorting and searching use the documents' raw values, as tabular's
// database queries did: dates sort as dates (not as the "Today at ..."
// text), strings in binary order (case-sensitive, as MongoDB), and only
// strings and numbers are searched (not dates, not the HTML a column
// renders).
const sortValue = function(val) {
    if (val instanceof Date) {
        return val.getTime();
    }
    return val === null || val === undefined ? '' : val;
};
const searchValue = function(val) {
    return typeof val === 'string' || typeof val === 'number' ? String(val) : '';
};
// Compares the sort values as they are (DataTables' own string sorting
// ignores case).
$.fn.dataTable.ext.type.order['raw-pre'] = function(val) {
    return val;
};

// The fields a column reads: "emails.[0].address" reads emails.
const fieldOf = function(data) {
    return data.split(/\.?\[/)[0];
};

const buildColumns = function(def, views) {
    return def.columns.map(function(column) {
        const options = Object.assign({}, column, { defaultContent: column.defaultContent || '' });
        delete options.tmpl;
        if (column.tmpl) {
            // Rendered with Blaze when DataTables creates the cell
            options.createdCell = function(cell, cellData, rowData) {
                views.push(Blaze.renderWithData(column.tmpl, rowData, cell));
            };
            if (!column.data) {
                options.orderable = false;
            }
        }
        if (column.data) {
            const display = column.render;
            options.type = 'raw';
            options.render = function(val, type, doc, meta) {
                if (type === 'sort' || type === 'type') {
                    return sortValue(val);
                }
                if (type === 'filter') {
                    return searchValue(val);
                }
                if (column.tmpl) {
                    return '';
                }
                return display ? display(val, type, doc, meta) : val;
            };
        }
        return options;
    });
};

Template.dataTable.helpers({
    // The other attributes go on the <table>
    atts: function() {
        const atts = Object.assign({}, this);
        delete atts.table;
        delete atts.selector;
        return atts;
    }
});

Template.dataTable.onCreated(function() {
    const instance = this;
    instance.autorun(function() {
        const def = Template.currentData().table;
        if (def.pub) {
            instance.subscribe(def.pub);
        }
    });
});

Template.dataTable.onRendered(function() {
    const instance = this;
    const $table = instance.$('table');
    let table = null;
    let tableDef = null;
    instance.views = [];

    // Emptied in place: the cells' createdCell keeps this array
    const removeViews = function() {
        instance.views.splice(0).forEach(function(view) {
            Blaze.remove(view);
        });
    };

    instance.autorun(function() {
        const data = Template.currentData();
        const def = data.table;

        // The documents, with only the fields the columns read
        let docs = [];
        if (!('selector' in data) || data.selector) {
            const fields = { _id: 1 };
            def.columns.forEach(function(column) {
                if (typeof column.data === 'string') {
                    fields[fieldOf(column.data)] = 1;
                }
            });
            (def.extraFields || []).forEach(function(field) {
                fields[field] = 1;
            });
            docs = def.collection.find(data.selector || {}, { fields: fields }).fetch();
        }

        Tracker.nonreactive(function() {
            if (table && tableDef !== def) {
                removeViews();
                table.destroy();
                $table.empty().append('<tfoot></tfoot>');
                table = null;
            }
            if (!table) {
                tableDef = def;
                const options = Object.assign({}, def);
                ['collection', 'pub', 'extraFields'].forEach(function(key) {
                    delete options[key];
                });
                Object.assign(options, {
                    columns: buildColumns(def, instance.views),
                    data: docs,
                    // As aldeed:tabular: no initial sorting, the
                    // processing indicator (hidden)
                    order: [],
                    processing: true,
                    // Texts as with tabular, which counted only the
                    // matching documents: no "(filtered from N total
                    // entries)", and an empty search shows the same text as
                    // an empty table
                    language: Object.assign({
                        infoFiltered: '',
                        zeroRecords: 'No data available in table'
                    }, def.language)
                });
                table = $table.DataTable(options);
            } else {
                // Same page, sorting and search
                removeViews();
                table.clear();
                table.rows.add(docs);
                table.draw(false);
            }
        });
    });

    instance.table = function() {
        return table;
    };
});

Template.dataTable.onDestroyed(function() {
    (this.views || []).forEach(function(view) {
        Blaze.remove(view);
    });
    const table = this.table && this.table();
    if (table) {
        table.destroy();
    }
});
