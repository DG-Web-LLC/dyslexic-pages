"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

/**
 * Saves the default font, and the font-faces of every bundled and installed font for pages with their own.
 * Keeping them ready in local storage means each page does a single read instead of looking up
 * settings and font files.
 */
async function updatePageFont() {
    let current = await dp.font.getCurrent();
    let faces = {};

    for ( let font of await dp.font.fetch.available() ) {
        faces[font.name] = font['font-faces'] ?? [];
    }

    for ( let font of await dp.font.fetch.user() ) {
        faces[font.name] ??= font['font-faces'];
    }

    await dp.api.storage.local.set({
        'page-font': { name: current.name, 'font-faces': faces[current.name] ?? [] },
        'font-faces': faces,
    });
}

let lastUpdate = Promise.resolve();

/**
 * Updates one at a time, so an older update cannot finish last.
 */
function update() {
    lastUpdate = lastUpdate.then(updatePageFont).catch(console.error);
}

dp.api.runtime.onInstalled.addListener(update);
dp.api.runtime.onStartup.addListener(update);
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( (area === 'sync' && 'current-font' in changes) || (area === 'local' && 'installed-fonts' in changes) ) {
        update();
    }
});

})();
