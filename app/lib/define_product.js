// defineProduct({...}): how a product declares what it gives the platform.
// Each of the product's entry files ends with
//     export default defineProduct({ ... });
// with the keys of its side (below). The declaration is checked when it is
// made, at startup: an unknown key (a typo), a key in the wrong file or a value
// of the wrong type throws, instead of a default silently taking over. The
// platform's loaders (lib/product.js, server/product.js, client/product.js)
// then check that each file declared only its own keys.
const DEFINITION = Symbol('product definition');

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isString = value => typeof value === 'string';
const isStringOrNull = value => value === null || isString(value);
const isFunction = value => typeof value === 'function';
const isArrayOf = test => value => Array.isArray(value) && value.every(test);

// Settings: the platform's own fields are TOS and privacy (lib/settings.js)
const SETTINGS_KEY = /^[A-Za-z][A-Za-z0-9_]*$/;
const SETTINGS_TYPES = ['text', 'textarea'];

// Throws an Error that names the product file and the key
const fail = function(where, message) {
    throw new Error('defineProduct (' + where + '): ' + message);
};

const checkKeys = function(where, object, allowed, required) {
    Object.keys(object).forEach(function(key) {
        if (!allowed.includes(key)) {
            fail(where, 'unknown key "' + key + '" (allowed: ' + allowed.join(', ') + ')');
        }
    });
    (required || []).forEach(function(key) {
        if (!(key in object)) {
            fail(where, 'missing "' + key + '"');
        }
    });
};

const checkBrand = function(brand) {
    if (!isObject(brand)) fail('brand', 'must be an object');
    checkKeys('brand', brand, ['name', 'title', 'description', 'logo', 'headTags'], ['name', 'title', 'description']);
    ['name', 'title', 'description'].forEach(function(key) {
        if (!isString(brand[key])) fail('brand', key + ' must be a string');
    });
    if (brand.logo !== undefined) {
        if (!isObject(brand.logo)) fail('brand', 'logo must be an object { small, large }');
        checkKeys('brand.logo', brand.logo, ['small', 'large']);
        Object.keys(brand.logo).forEach(function(key) {
            if (!isString(brand.logo[key])) fail('brand', 'logo.' + key + ' must be a URL');
        });
    }
    if (brand.headTags !== undefined && !isArrayOf(isString)(brand.headTags)) {
        fail('brand', 'headTags must be an array of strings (HTML)');
    }
};

const checkSettingsFields = function(fields) {
    if (!Array.isArray(fields)) fail('settingsFields', 'must be an array');
    const seen = [];
    fields.forEach(function(field, index) {
        const where = 'settingsFields[' + index + ']';
        if (!isObject(field)) fail(where, 'must be an object');
        checkKeys(where, field, ['key', 'label', 'type', 'secret', 'link'], ['key', 'label', 'type', 'secret']);
        if (!isString(field.key) || !SETTINGS_KEY.test(field.key)) fail(where, 'key must be a word (letters, digits, _)');
        if (['TOS', 'privacy', '_id'].includes(field.key)) fail(where, 'key "' + field.key + '" is the platform\'s');
        if (seen.includes(field.key)) fail(where, 'key "' + field.key + '" is declared twice');
        seen.push(field.key);
        if (!isString(field.label)) fail(where, 'label must be an i18n key');
        if (!SETTINGS_TYPES.includes(field.type)) fail(where, 'type must be one of ' + SETTINGS_TYPES.join(', '));
        if (typeof field.secret !== 'boolean') fail(where, 'secret must be true or false');
        if (field.link !== undefined) {
            if (!isObject(field.link)) fail(where, 'link must be an object { url, label, icon }');
            checkKeys(where + '.link', field.link, ['url', 'label', 'icon'], ['url', 'label']);
            ['url', 'label'].concat(field.link.icon === undefined ? [] : ['icon']).forEach(function(key) {
                if (!isString(field.link[key])) fail(where, 'link.' + key + ' must be a string');
            });
        }
    });
};

const TAB_KEYS = ['id', 'title', 'icon', 'template', 'order'];
const checkProjectPage = function(page) {
    if (!isObject(page)) fail('projectPage', 'must be an object');
    checkKeys('projectPage', page, ['tabs', 'visualization', 'info', 'events', 'subscriptions']);
    if (page.tabs !== undefined) {
        if (!Array.isArray(page.tabs)) fail('projectPage', 'tabs must be an array');
        page.tabs.forEach(function(tab, index) {
            const where = 'projectPage.tabs[' + index + ']';
            if (!isObject(tab)) fail(where, 'must be an object');
            checkKeys(where, tab, TAB_KEYS, TAB_KEYS);
            ['id', 'title', 'icon', 'template'].forEach(function(key) {
                if (!isString(tab[key])) fail(where, key + ' must be a string' + (key === 'title' ? ' (an i18n key)' : ''));
            });
            if (typeof tab.order !== 'number') fail(where, 'order must be a number');
        });
    }
    ['visualization', 'info'].forEach(function(key) {
        if (page[key] !== undefined && !isStringOrNull(page[key])) fail('projectPage', key + ' must be a template name or null');
    });
    if (page.events !== undefined && !isObject(page.events)) fail('projectPage', 'events must be an event map (an object)');
    if (page.subscriptions !== undefined && !isArrayOf(isString)(page.subscriptions)) {
        fail('projectPage', 'subscriptions must be an array of publication names');
    }
};

const checkPages = function(pages) {
    if (!isObject(pages)) fail('pages', 'must be an object');
    checkKeys('pages', pages, ['home', 'help']);
    Object.keys(pages).forEach(function(key) {
        if (!isStringOrNull(pages[key])) fail('pages', key + ' must be a template name or null');
    });
};

// Every key a product can declare: in which entry file, and its check
export const PRODUCT_KEYS = {
    // both.js
    brand: { side: 'both', check: checkBrand },
    projectFields: { side: 'both', check: value => isObject(value) || fail('projectFields', 'must be an object of SimpleSchema fields') },
    settingsFields: { side: 'both', check: checkSettingsFields },
    // server.js
    initialProject: { side: 'server', check: value => isFunction(value) || fail('initialProject', 'must be a function') },
    editableProjectFields: { side: 'server', check: value => isArrayOf(isString)(value) || fail('editableProjectFields', 'must be an array of field names') },
    removeProjectData: { side: 'server', check: value => isFunction(value) || fail('removeProjectData', 'must be an async function') },
    discussionTarget: { side: 'server', check: value => isFunction(value) || fail('discussionTarget', 'must be an async function') },
    discussionAdded: { side: 'server', check: value => isFunction(value) || fail('discussionAdded', 'must be an async function') },
    // client.js
    projectPage: { side: 'client', check: checkProjectPage },
    pages: { side: 'client', check: checkPages }
};
const FILES = { both: 'both.js', server: 'server.js', client: 'client.js' };

export const defineProduct = function(definition) {
    if (!isObject(definition)) fail('product', 'defineProduct takes an object');
    Object.keys(definition).forEach(function(key) {
        if (!PRODUCT_KEYS[key]) {
            fail(key, 'unknown key "' + key + '" (known: ' + Object.keys(PRODUCT_KEYS).join(', ') + ')');
        }
        PRODUCT_KEYS[key].check(definition[key]);
    });
    return Object.freeze(Object.assign({ [DEFINITION]: true }, definition));
};

// For the platform's loaders: the declaration exported by one entry file
// (`side`: both, server or client), checked to be a defineProduct result
// with only that file's keys
export const productDefinition = function(module, side) {
    const file = FILES[side];
    const definition = module && module.default;
    if (!definition || !definition[DEFINITION]) {
        throw new Error('The product\'s ' + file + ' must end with: export default defineProduct({ ... }) (see docs/platform/PRODUCT-CONTRACT.md)');
    }
    Object.keys(definition).forEach(function(key) {
        if (PRODUCT_KEYS[key].side !== side) {
            throw new Error('defineProduct: "' + key + '" belongs in the product\'s ' + FILES[PRODUCT_KEYS[key].side] + ', not in ' + file);
        }
    });
    if (side === 'both' && !definition.brand) {
        throw new Error('defineProduct: the product\'s both.js must declare its brand');
    }
    return definition;
};
