"use strict";

if ( typeof dp === 'undefined' || typeof dp.settings === 'undefined' ) {
    throw new Error('Failed to load dependency: src/settings.js');
}

/**
 * Applies the saved theme to an extension page and keeps it up to date.
 * "system" leaves the choice to the browser. The colors are in src/style/theme.css.
 */
(() => {

async function applyTheme() {
    let theme = await dp.settings.get('theme');

    if ( theme === 'system' ) {
        delete document.documentElement.dataset.theme;
    } else {
        document.documentElement.dataset.theme = theme;
    }
}

dp.api.storage.onChanged.addListener((changes, area) => {
    if ( area === 'sync' && 'theme' in changes ) {
        applyTheme();
    }
});

applyTheme();

})();
