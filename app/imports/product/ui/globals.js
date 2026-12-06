// Variables that the product's client files assign and read without
// declaring them (implicit globals), declared on the global object so that
// they stay shared between files in strict mode (see client/lib/globals.js,
// which declares the platform's: thisProjectID, thisProject, item).
// Imported by client.js before the product's templates.
[
    'thisProcess',
    'thisActivity',
    'activityData',
    'thisContradictionID',
    'thisMode',
    'width',
    'height',
    'thisFlowID',
    'dataActivityMode',
    'dataProcessId',
    'dataActivityId',
    'activity',
].forEach(function(name) {
    if (!(name in globalThis)) {
        globalThis[name] = undefined;
    }
});
