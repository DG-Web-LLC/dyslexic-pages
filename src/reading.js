"use strict";

if ( typeof dp === 'undefined' || typeof dp.pages === 'undefined' ) {
    throw new Error('Failed to load dependency: src/pages.js');
}

/**
 * The reading settings: text size, spacing, high-contrast mode and the reading ruler. The ruler
 * works on any page, and the others on pages that show the chosen font. A website can have its own
 * settings, which then replace all of the general ones. src/content/reading.js applies them.
 */
(() => {

const KEY = 'reading';
const PREFIX = 'reading:';

// Each slider starts at `off` or passes it. There the page keeps its own style.
const RANGES = {
    size: { min: 80, max: 200, step: 10, off: 100 },      // Percent
    letters: { min: 0, max: 30, step: 2, off: 0 },        // Hundredths of the text size
    words: { min: 0, max: 80, step: 5, off: 0 },          // Hundredths of the text size
    lines: { min: 120, max: 300, step: 10, off: 120 },    // Percent of the text size
    rulerHeight: { min: 30, max: 200, step: 10, off: null }, // Pixels
};

// Text and links have a contrast of at least 7:1, the strictest level of the web's accessibility rules
const COLORS = {
    white: { back: '#ffffff', text: '#000000', link: '#0000b3', control: '#e8e8e8', scheme: 'light' },
    cream: { back: '#fdf5dc', text: '#1a1a1a', link: '#00318c', control: '#f1e6c2', scheme: 'light' },
    blue: { back: '#dcedff', text: '#0b1a2b', link: '#00308a', control: '#c4dffa', scheme: 'light' },
    black: { back: '#121212', text: '#ffffff', link: '#9fd0ff', control: '#303030', scheme: 'dark' },
    yellow: { back: '#000000', text: '#ffff00', link: '#66ffff', control: '#2b2b00', scheme: 'dark' },
};

const DEFAULTS = {
    size: 100,
    letters: 0,
    words: 0,
    lines: 120,
    contrast: false,
    colors: 'cream',
    ruler: false,
    rulerHeight: 60,
};

dp.reading = {
    RANGES,
    COLORS,
    DEFAULTS,
    get: getReading,
    set: setReading,
    remove: removeReading,
    reset: resetReading,
    find: findReading,
    listSites: listSites,
    isValid: isValid,
    isSavedKey: (key) => key === KEY || (key.startsWith(PREFIX) && key.length > PREFIX.length),
    isChange: (changes, area) => area === 'sync' && Object.keys(changes).some((key) => key === KEY || key.startsWith(PREFIX)),
};

const getKey = (site) => (site ? PREFIX + site : KEY);

/**
 * @param {string|null} site the website that has its own settings, or null for the general ones
 */
async function getReading(site = null) {
    let key = getKey(site);

    return { ...DEFAULTS, ...(await dp.api.storage.sync.get(key))[key] };
}

async function setReading(site, reading) {
    await dp.api.storage.sync.set({ [getKey(site)]: reading });
}

/**
 * A website then uses the general settings again. Without a website, those go back to normal.
 */
async function removeReading(site = null) {
    await dp.api.storage.sync.remove(getKey(site));
}

async function resetReading() {
    await dp.api.storage.sync.remove([KEY, ...(await listSites()).map(getKey)]);
}

async function listSites() {
    return Object.keys(await dp.api.storage.sync.get(null))
        .filter((key) => key.startsWith(PREFIX))
        .map((key) => key.slice(PREFIX.length))
        .sort();
}

/**
 * Finds the settings for an address. A website's own settings also cover its subdomains.
 *
 * @returns {Promise<{site: string|null, reading: object}>} site is null for the general settings
 */
async function findReading(address) {
    let host = dp.pages.getSite(address);
    let [site = null] = (await listSites())
        .filter((site) => host === site || host.endsWith(`.${site}`))
        .sort((a, b) => b.length - a.length);

    return { site, reading: await getReading(site) };
}

/**
 * Whether a value from a settings file is safe to save.
 */
function isValid(reading) {
    return typeof reading === 'object' && reading !== null && Object.entries(reading).every(([name, value]) => {
        if ( name in RANGES ) {
            return Number.isFinite(value) && value >= RANGES[name].min && value <= RANGES[name].max;
        }

        return name === 'colors' ? Object.hasOwn(COLORS, value) : ['contrast', 'ruler'].includes(name) && typeof value === 'boolean';
    });
}

})();
