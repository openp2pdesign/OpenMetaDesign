// Variables that several client files assign and read without declaring
// them (implicit globals). Meteor 3 runs files with import/export in strict
// mode, where assigning an undeclared variable throws; declaring them here,
// on the global object, keeps them shared between files as before. This file
// is in client/lib, so it loads before the templates' code.
// The platform's; the product declares its own (imports/product/ui/globals.js).
[
    'thisProjectID',
    'thisProject',
    'item',
].forEach(function(name) {
    if (!(name in globalThis)) {
        globalThis[name] = undefined;
    }
});
