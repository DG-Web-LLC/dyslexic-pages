"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

/**
 * The saved pages and websites that get the chosen font automatically.
 *
 * An entry is either a whole website ("example.com", which includes its subdomains) or one
 * page ("example.com/article?id=1"). Only pages contain a slash. Each entry has its own key
 * in synced storage, as a single synced value is too small to hold a long list. The value is
 * the entry's own font, or true if it uses the default font.
 */
(() => {

const PREFIX = 'page:';
const ALL_SITES = 'all-sites';

dp.pages = {
    list: listPages,
    add: addPage,
    remove: removePage,
    reset: resetPages,
    isPage: (address) => address.includes('/'),
    getPage: getPageEntry,
    getSite: getSiteEntry,
    fromText: getEntryFromText,
    findMatches: findMatches,
    isAllSites: isAllSites,
    getKey: (address) => PREFIX + address,
    isSavedKey: (key) => key.startsWith(PREFIX) && key.length > PREFIX.length,
    setAllSites: setAllSites,
    isChange: (changes, area) => area === 'sync' && Object.keys(changes).some((key) => key === ALL_SITES || key.startsWith(PREFIX)),
};

/**
 * Whether every site gets the default font. This goes before the saved entries but never
 * changes them, so they apply again once it is turned off.
 */
async function isAllSites() {
    return (await dp.api.storage.sync.get(ALL_SITES))[ALL_SITES] === true;
}

async function setAllSites(isOn) {
    await dp.api.storage.sync.set({ [ALL_SITES]: isOn });
}

/**
 * @returns {Promise<{address: string, font: object|null}[]>} font is null for the default font
 */
async function listPages() {
    let saved = await dp.api.storage.sync.get(null);

    return Object.keys(saved)
        .filter((key) => key.startsWith(PREFIX))
        .sort()
        .map((key) => ({ address: key.slice(PREFIX.length), font: saved[key] === true ? null : saved[key] }));
}

/**
 * Saves an entry, or changes the font of a saved one. Without a font it uses the default font.
 */
async function addPage(address, font = null) {
    let value = font ? { name: font.name, author: font.author } : true;

    await dp.api.storage.sync.set({ [PREFIX + address]: value });
}

async function removePage(address) {
    await dp.api.storage.sync.remove(PREFIX + address);
}

/**
 * Clears the whole list and turns off "all sites".
 */
async function resetPages() {
    let keys = (await listPages()).map((entry) => PREFIX + entry.address);

    await dp.api.storage.sync.remove([ALL_SITES, ...keys]);
}

/**
 * The entry for one page. The scheme, "www.", a trailing slash and the #section are left out,
 * as they lead to the same page. The ?query stays, since many websites use it to pick the page.
 */
function getPageEntry(address) {
    let url = new URL(address);
    let path = url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : url.pathname;

    return (url.protocol === 'file:' ? 'file://' : getSiteEntry(address)) + path + url.search;
}

/**
 * The entry for a whole website, or an empty string for files on the computer.
 */
function getSiteEntry(address) {
    return new URL(address).host.replace(/^www\./, '');
}

/**
 * Turns a typed address into an entry: a page if it has a path, otherwise the whole website.
 * Returns null if it is not a web address.
 */
function getEntryFromText(text) {
    let address = text.trim();
    let url;

    try {
        url = new URL(address.includes('://') ? address : `https://${address}`);
    } catch {
        return null;
    }

    if ( !['http:', 'https:'].includes(url.protocol) || !(url.hostname.includes('.') || url.hostname === 'localhost') ) {
        return null;
    }

    return url.pathname === '/' && url.search === '' ? getSiteEntry(url.href) : getPageEntry(url.href);
}

/**
 * Finds the saved entries that cover an address, closest match first: the page itself, then
 * the website, then any wider website. The first one decides the font.
 */
async function findMatches(address) {
    let page = getPageEntry(address);
    let site = getSiteEntry(address);

    return (await listPages())
        .filter((entry) => dp.pages.isPage(entry.address)
            ? entry.address === page
            : entry.address === site || site.endsWith(`.${entry.address}`))
        .sort((a, b) => dp.pages.isPage(b.address) - dp.pages.isPage(a.address) || b.address.length - a.address.length);
}

})();
