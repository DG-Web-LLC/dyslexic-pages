"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

dp.settings = {
    _cache: {},
    set: setSetting,
    get: getSetting,
    reset: resetSettings,
};

/**
 * Returns the saved value, or the one from resources/defaults.json if nothing is saved.
 */
async function getSetting(name) {
    let saved = await dp.api.storage.sync.get(name);

    if ( typeof saved[name] !== 'undefined' ) {
        return saved[name];
    }
    if ( typeof dp.settings._cache.default === 'undefined' ) {
        dp.settings._cache.default = await (await dp.file.get('/resources/defaults.json')).json();
    }

    return dp.settings._cache.default[name];
}

async function setSetting(name, value) {
    await dp.api.storage.sync.set({ [name]: value });
}

/**
 * Removes saved values, so the defaults apply again.
 *
 * @param {string|string[]|null} names one or more settings, or null for everything
 */
async function resetSettings(names = null) {
    if ( names === null ) {
        await dp.api.storage.sync.clear();
    } else {
        await dp.api.storage.sync.remove(names);
    }
}

})();
