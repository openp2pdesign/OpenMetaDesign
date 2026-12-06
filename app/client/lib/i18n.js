// Translations with universe:i18n (replaces tap:i18n and tap:i18n-ui).
// Templates keep using {{_ "key"}} and {{_ "key" name=value}}.
import { i18n } from 'meteor/universe:i18n';
import { Template } from 'meteor/templating';
import { ReactiveVar } from 'meteor/reactive-var';

import '../../i18n/en/en.i18n.json';
import '../../i18n/es/es.i18n.json';
// The product's name, for the key of the chosen language in localStorage
// (OpenMetaDesign's is 'openmetadesign': the key users already have)
import productInfo from '/imports/product/product.json';

const LANGUAGE_KEY = productInfo.name + '.language';

export const languages = [
    { tag: 'en', name: 'English' },
    { tag: 'es', name: 'Español' },
];

i18n.setOptions({
    defaultLocale: 'en',
    // Same placeholders as tap:i18n: "Delete the user __user_name__?"
    open: '__',
    close: '__',
    // Empty translations render empty, as with tap:i18n (some English help
    // texts and all Spanish ones are empty), instead of showing the key.
    hideMissing: true,
});

const currentLocale = new ReactiveVar(i18n.getLocale());
i18n.onChangeLocale(locale => currentLocale.set(locale));

export const getLanguage = () => currentLocale.get();

export function setLanguage(tag) {
    try {
        localStorage.setItem(LANGUAGE_KEY, tag);
    } catch (e) {
        // localStorage unavailable (private mode): keep the choice for this page only.
    }
    return i18n.setLocale(tag, { noDownload: true });
}

// {{_ "key"}} and {{_ "key" name=value}}: reactive on the current language.
Template.registerHelper('_', function (key, ...args) {
    currentLocale.get();
    const last = args[args.length - 1];
    const params = last && last.hash ? last.hash : {};
    return i18n.__(key, params);
});

let saved = null;
try {
    saved = localStorage.getItem(LANGUAGE_KEY);
} catch (e) {
    saved = null;
}
i18n.setLocale(languages.some(l => l.tag === saved) ? saved : 'en', { noDownload: true });
