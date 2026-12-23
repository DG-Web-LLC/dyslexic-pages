"use strict";

if ( typeof dp === 'undefined' || typeof dp.settings === 'undefined' || typeof dp.reading === 'undefined' ) {
    throw new Error('Failed to load dependency: src/settings.js and src/reading.js');
}

/**
 * Turns every saved setting into text for a file, and back. The files of installed fonts are not
 * included, as they can be large.
 */
(() => {

const APP = 'dyslexic-pages';

dp.backup = {
    create: createBackup,
    restore: restoreBackup,
};

const isBoolean = (value) => typeof value === 'boolean';
const isText = (value) => typeof value === 'string' && value.length <= 500;

/**
 * Font names are used in CSS and author links in the page, so anything unusual is refused.
 */
function isFont(value) {
    return typeof value === 'object' && value !== null
        && isText(value.name) && value.name.trim() !== '' && !/["\\\p{Cc}]/u.test(value.name)
        && isText(value.author?.name) && isText(value.author?.link)
        && (value.author.link === '' || /^https?:\/\//.test(value.author.link))
        && (value.source === undefined || isText(value.source) && /^https?:\/\//.test(value.source));
}

// What each setting may contain. A new setting also has to be added here.
const CHECKS = {
    'all-sites': isBoolean,
    'context-menu': isBoolean,
    'current-font': isFont,
    'font-columns': (value) => ['auto', '1', '2', '3', '4', '5'].includes(String(value)),
    'theme': (value) => ['system', 'light', 'dark'].includes(value),
    'tooltips': isBoolean,
    'user-fonts': (value) => Array.isArray(value) && value.every(isFont),
};

function isValid(name, value) {
    if ( dp.pages.isSavedKey(name) ) {
        return value === true || isFont(value);
    }
    if ( dp.reading.isSavedKey(name) ) {
        return dp.reading.isValid(value);
    }

    return Object.hasOwn(CHECKS, name) && CHECKS[name](value);
}

/**
 * @returns {Promise<string>} the text for the file
 */
async function createBackup() {
    return JSON.stringify({
        app: APP,
        version: dp.api.runtime.getManifest().version,
        settings: await dp.api.storage.sync.get(null),
    }, null, 4);
}

/**
 * Replaces every setting with the ones in the file. Settings that are not valid are left out.
 *
 * @param {string} text the text from the file
 * @throws if the file is not a backup, or cannot be saved. The current settings are then kept
 */
async function restoreBackup(text) {
    let backup = JSON.parse(text);

    if ( backup?.app !== APP || typeof backup.settings !== 'object' || backup.settings === null ) {
        throw new Error('Not a Dyslexic Pages settings file');
    }

    let settings = Object.fromEntries(Object.entries(backup.settings).filter(([name, value]) => isValid(name, value)));
    let previous = await dp.api.storage.sync.get(null);

    await dp.api.storage.sync.clear();
    try {
        await dp.api.storage.sync.set(settings);
    } catch (err) {
        await dp.api.storage.sync.clear();
        await dp.api.storage.sync.set(previous);
        throw err;
    }
}

})();
