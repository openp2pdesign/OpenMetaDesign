// britecharts' line chart (2.8.9), loaded from the AMD sources the package
// ships in src/charts, so it runs on the app's npm d3 modules.
// dist/umd/line.min.js embeds its own copy of d3, including d3-color 1.x
// (ReDoS when parsing colour strings, fixed in d3-color 3.1.0, which the
// app's package.json forces through "overrides"). britecharts 3.0.0 still
// embeds the old copy.
//
// Each source file calls define(factory): while a file is loaded, a global
// define() keeps its factory, which then gets a require() that returns the
// files already loaded (by name) or the npm modules below.

const npmModules = {
    'base-64': require('base-64'),
    'd3-array': require('d3-array'),
    'd3-axis': require('d3-axis'),
    'd3-collection': require('d3-collection'),
    'd3-dispatch': require('d3-dispatch'),
    'd3-ease': require('d3-ease'),
    'd3-format': require('d3-format'),
    'd3-scale': require('d3-scale'),
    'd3-selection': require('d3-selection'),
    'd3-shape': require('d3-shape'),
    'd3-time': require('d3-time'),
    'd3-time-format': require('d3-time-format'),
    'd3-transition': require('d3-transition')
};
const loaded = {};

const amdRequire = function(name) {
    // './helpers/color' (from line.js) or './color' (from a helper)
    const file = name.replace(/^\.\/(helpers\/)?/, '');
    if (file in loaded) {
        return loaded[file];
    }
    if (name in npmModules) {
        return npmModules[name];
    }
    throw new Error('britecharts_line.js: module not loaded: ' + name);
};

const load = function(file, loadFile) {
    const previousDefine = window.define;
    let factory;
    window.define = function(f) {
        factory = f;
    };
    try {
        // style.js is CommonJS: then its exports are used
        const exported = loadFile();
        loaded[file] = factory ? factory(amdRequire) : exported;
    } finally {
        window.define = previousDefine;
    }
};

// In dependency order (require, not import: the global define must be set
// before each file runs)
load('color', () => require('britecharts/src/charts/helpers/color.js'));
load('constants', () => require('britecharts/src/charts/helpers/constants.js'));
load('style', () => require('britecharts/src/charts/helpers/style.js'));
load('date', () => require('britecharts/src/charts/helpers/date.js'));
load('number', () => require('britecharts/src/charts/helpers/number.js'));
load('filter', () => require('britecharts/src/charts/helpers/filter.js'));
load('load', () => require('britecharts/src/charts/helpers/load.js'));
load('axis', () => require('britecharts/src/charts/helpers/axis.js'));
load('export', () => require('britecharts/src/charts/helpers/export.js'));
load('line', () => require('britecharts/src/charts/line.js'));

export default loaded.line;
