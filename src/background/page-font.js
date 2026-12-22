"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

/**
 * Saves the font that pages should use, or null when switched off. Keeping it ready in local
 * storage means each page does a single read instead of looking up settings and font files.
 */
async function updatePageFont() {
    let font = null;

    if ( await dp.settings.get('enabled') ) {
        let current = await dp.font.getCurrent();
        let bundled = await dp.font.fetch.local(current.name);

        font = { name: current.name, 'font-faces': bundled?.['font-faces'] ?? [] };
    }

    await dp.api.storage.local.set({ 'page-font': font });
}

const update = () => updatePageFont().catch(console.error);

dp.api.runtime.onInstalled.addListener(update);
dp.api.runtime.onStartup.addListener(update);
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( area === 'sync' && ('enabled' in changes || 'current-font' in changes) ) {
        update();
    }
});

})();
