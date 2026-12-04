import { languages, getLanguage, setLanguage } from '../../../lib/i18n.js';

/*****************************************************************************/
/* I18nDropdown: Event Handlers */
/*****************************************************************************/
Template.I18nDropdown.events({
    'click a[data-language]': function (event) {
      event.preventDefault();

      setLanguage(this.tag);
    }
});

/*****************************************************************************/
/* I18nDropdown: Helpers */
/*****************************************************************************/
// Same helpers tap:i18n-ui provided to this template.
Template.I18nDropdown.helpers({
    i18n_enabled: function () {
      return languages.length > 0;
    },
    i18n_currentLanguage: function () {
      const tag = getLanguage();
      return languages.find(l => l.tag === tag) || languages[0];
    },
    i18n_sortedLanguages: function () {
      return languages.slice().sort((a, b) => a.name.localeCompare(b.name));
    }
});

/*****************************************************************************/
/* I18nDropdown: Lifecycle Hooks */
/*****************************************************************************/
Template.I18nDropdown.onCreated(function () {
});

Template.I18nDropdown.onRendered(function () {
});

Template.I18nDropdown.onDestroyed(function () {
});
