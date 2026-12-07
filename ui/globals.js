// Variables that the product's client files assign and read without
// declaring them (implicit globals), declared on the global object so that
// they stay shared between files in strict mode (see client/lib/globals.js,
// which declares the platform's: item). thisProject and thisProjectID are the
// product's own (its modals set them); the project of the page is
// currentProject() / currentProjectId() (imports/platform/api.js).
// Imported by client.js before the product's templates.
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
    'dataActivityMode',
    'dataProcessId',
    'dataActivityId',
    'activity',
].forEach(function(name) {
    if (!(name in globalThis)) {
        globalThis[name] = undefined;
    }
});
