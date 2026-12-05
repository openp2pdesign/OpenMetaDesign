// Variables that several client files assign and read without declaring
// them (implicit globals). Meteor 3 runs files with import/export in strict
// mode, where assigning an undeclared variable throws; declaring them here,
// on the global object, keeps them shared between files as before. This file
// is in client/lib, so it loads before the templates' code.
[
    'thisProjectID',
    'thisProject',
    'thisProcess',
    'thisActivity',
    'activityData',
    'thisContradictionID',
    'thisMode',
    'width',
    'height',
    'thisFlowID',
    'item',
    'dataActivityMode',
    'dataProcessId',
    'dataActivityId',
    'activity',
].forEach(function(name) {
    if (!(name in globalThis)) {
        globalThis[name] = undefined;
    }
});
