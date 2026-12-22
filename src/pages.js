"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

/**
 * The saved pages and websites that get the chosen font automatically.
 *
 * An entry is either a whole website ("example.com", which includes its subdomains) or one
 * page ("example.com/article?id=1"). Only pages contain a slash. Each entry has its own key
 * in synced storage, as a single synced value is too small to hold a long list.
 */
(() => {

const PREFIX = 'page:';

dp.pages = {
    list: listPages,
    add: addPage,
    remove: removePage,
    isPage: (entry) => entry.includes('/'),
    getPage: getPageEntry,
    getSite: getSiteEntry,
    fromText: getEntryFromText,
    findMatches: findMatches,
    isChange: (changes, area) => area === 'sync' && Object.keys(changes).some((key) => key.startsWith(PREFIX)),
};

async function listPages() {
    let saved = await dp.api.storage.sync.get(null);

    return Object.keys(saved)
        .filter((key) => key.startsWith(PREFIX))
        .map((key) => key.slice(PREFIX.length))
        .sort();
}

async function addPage(entry) {
    await dp.api.storage.sync.set({ [PREFIX + entry]: true });
}

async function removePage(entry) {
    await dp.api.storage.sync.remove(PREFIX + entry);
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
 * Finds the saved entries that cover an address.
 */
async function findMatches(address) {
    let page = getPageEntry(address);
    let site = getSiteEntry(address);

    return (await listPages()).filter((entry) => dp.pages.isPage(entry)
        ? entry === page
        : entry === site || site.endsWith(`.${entry}`));
}

})();
