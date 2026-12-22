"use strict";

if ( typeof dp === 'undefined' || typeof dp.font === 'undefined' || typeof dp.pages === 'undefined' ) {
    throw new Error('Failed to load dependency: src/font/loader.js and src/pages.js');
}

/**
 * Installs fonts from a file or a font server, and edits them. Only the settings pages need this.
 *
 * The font's name goes on the user's list in synced storage. Its files are too big for that, so
 * they stay in local storage: each in its own "font-file:<id>" entry, with "installed-fonts"
 * listing the font-faces that use them. src/font/loader.js reads them back.
 */
(() => {

const FILE_PREFIX = 'font-file:';
// Pages read the files each time they use the font, and Chrome allows an extension 10 MB in total
const MAX_SIZE = 4 * 1024 * 1024;
const MAX_FILES = 60;

// Both use the same address format. Regular and bold with their italics come first, then less for
// fonts that do not have them all.
const STYLES = [':ital,wght@0,400;0,700;1,400;1,700', ':wght@400;700', ''];
const SERVERS = {
    google: {
        name: 'Google Fonts',
        site: 'https://fonts.google.com/',
        styles: 'https://fonts.googleapis.com/css2?family=',
        files: 'https://fonts.gstatic.com/',
        getPage: (name) => `https://fonts.google.com/specimen/${toQuery(name)}`,
    },
    bunny: {
        name: 'Bunny Fonts',
        site: 'https://fonts.bunny.net/',
        styles: 'https://fonts.bunny.net/css2?family=',
        files: 'https://fonts.bunny.net/',
        getPage: (name) => `https://fonts.bunny.net/family/${name.toLowerCase().replaceAll(' ', '-')}`,
    },
};

dp.font.servers = SERVERS;
dp.font.toName = toName;
dp.font.canInstall = canInstall;
dp.font.installFile = installFile;
dp.font.installFromServer = installFromServer;
dp.font.fetch.serverNames = fetchServerNames;
dp.font.editUser = editUserFont;
dp.font.prune = pruneFonts;

/**
 * `code` says what went wrong: "listed", "bad-file", "too-large", "not-found" or "not-saved".
 */
class InstallError extends Error {
    constructor(code) {
        super(`The font was not installed: ${code}`);
        this.code = code;
    }
}

function toQuery(name) {
    return encodeURIComponent(name).replaceAll('%20', '+');
}

/**
 * Leaves out characters that would break out of a CSS font name.
 */
function toName(text) {
    return text.replace(/["\\\p{Cc}]/gu, '').replace(/\s+/g, ' ').trim();
}

const isSame = (name, other) => name.toLowerCase() === other.toLowerCase();

/**
 * Whether the name is free. A font on the list without files, such as one added on another
 * computer, can still get them here.
 */
async function canInstall(name) {
    let withFiles = (await dp.font.fetch.user()).filter((font) => font['font-faces'].length > 0);

    return ![...await dp.font.fetch.available(), ...withFiles].some((font) => isSame(font.name, name));
}

function toBase64(buffer) {
    return new Promise((resolve, reject) => {
        let reader = new FileReader();

        reader.addEventListener('load', () => resolve(reader.result.slice(reader.result.indexOf(',') + 1)));
        reader.addEventListener('error', () => reject(reader.error));
        reader.readAsDataURL(new Blob([buffer]));
    });
}

/**
 * @param {object} font with its name, author and source
 * @param {{descriptors: object, buffer: ArrayBuffer}[]} faces those with the same buffer share a file
 * @returns {Promise<object>} the font, ready to show
 */
async function save(font, faces) {
    let buffers = new Map(faces.map(({ buffer }) => [buffer, FILE_PREFIX + crypto.randomUUID()]));

    if ( [...buffers.keys()].reduce((total, buffer) => total + buffer.byteLength, 0) > MAX_SIZE ) {
        throw new InstallError('too-large');
    }

    // Browsers refuse damaged and unsupported files here, before anything is saved
    try {
        await Promise.all([...buffers.keys()].map((buffer) => new FontFace('Check', buffer).load()));
    } catch {
        throw new InstallError('bad-file');
    }

    if ( !await canInstall(font.name) ) {
        throw new InstallError('listed');
    }

    let listed = (await dp.font.fetch.user()).find((other) => isSame(other.name, font.name));
    let name = listed?.name ?? font.name;
    let files = {};

    for ( let [buffer, key] of buffers ) {
        files[key] = await toBase64(buffer);
    }

    let fontFaces = faces.map(({ descriptors, buffer }) => ({ ...descriptors, 'font-family': name, file: buffers.get(buffer) }));

    try {
        // The list goes first, as pruning removes the files of fonts that are not on it
        await dp.font.addUser({ ...font, name });
        await dp.api.storage.local.set({
            ...files,
            'installed-fonts': { ...await dp.font.fetch.installed(), [name]: fontFaces },
        });
    } catch {
        if ( !listed ) {
            await dp.font.removeUser({ name });
        }
        throw new InstallError('not-saved');
    }

    return { ...font, name, 'font-faces': fontFaces };
}

/**
 * @param {File} file a .ttf, .otf, .woff or .woff2 file
 * @throws {InstallError}
 */
async function installFile(file, name) {
    if ( file.size > MAX_SIZE ) {
        throw new InstallError('too-large');
    }

    return save({ name, author: { name: '', link: '' } }, [{ descriptors: {}, buffer: await file.arrayBuffer() }]);
}

/**
 * Lists the font names to suggest. Bunny Fonts copies Google Fonts, so one list serves both. It
 * comes with the extension, so nothing is sent while typing.
 */
async function fetchServerNames() {
    dp.font._cache.serverNames ??= dp.file.get('/resources/font/google-fonts.json').then((response) => response.json());

    return dp.font._cache.serverNames;
}

async function download(url) {
    let response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });

    if ( !response.ok ) {
        throw new Error(`Response status: ${response.status}`);
    }

    return response;
}

/**
 * Asks the server which files the font has.
 *
 * @returns {Promise<{descriptors: object, url: string}[]>} empty if it does not have the font
 */
async function fetchFaces(server, name) {
    for ( let styles of STYLES ) {
        let sheet = new CSSStyleSheet();

        try {
            sheet.replaceSync(await (await download(server.styles + toQuery(name) + styles)).text());
        } catch {
            continue; // Google Fonts refuses styles that a font does not have
        }

        let faces = [...sheet.cssRules].filter((rule) => rule instanceof CSSFontFaceRule).map(({ style }) => ({
            descriptors: {
                style: style.getPropertyValue('font-style') || 'normal',
                weight: style.getPropertyValue('font-weight') || 'normal',
                'unicode-range': style.getPropertyValue('unicode-range') || 'U+0-10FFFF',
            },
            url: style.getPropertyValue('src').match(/url\("?([^")]+)"?\)/)?.[1] ?? '',
        })).filter((face) => face.url.startsWith(server.files));

        if ( faces.length > 0 ) {
            return faces;
        }
    }

    return [];
}

/**
 * Downloads a font once and keeps it, so web pages never contact the server.
 *
 * @param {string} id a key of dp.font.servers
 * @throws {InstallError}
 */
async function installFromServer(id, typedName) {
    let server = SERVERS[id];
    // Google Fonts needs the exact capital letters
    let name = (await fetchServerNames()).find((known) => isSame(known, typedName)) ?? typedName;

    if ( !await canInstall(name) ) {
        throw new InstallError('listed');
    }

    let faces = await fetchFaces(server, name);
    let urls = [...new Set(faces.map((face) => face.url))]; // One file can hold several weights
    let buffers;

    if ( urls.length === 0 ) {
        throw new InstallError('not-found');
    }
    if ( urls.length > MAX_FILES ) {
        throw new InstallError('too-large');
    }
    try {
        buffers = new Map(await Promise.all(urls.map(async (url) => [url, await (await download(url)).arrayBuffer()])));
    } catch {
        throw new InstallError('not-found');
    }

    return save(
        { name, author: { name: '', link: '' }, source: server.getPage(name) },
        faces.map(({ descriptors, url }) => ({ descriptors, buffer: buffers.get(url) }))
    );
}

/**
 * Changes a font on the user's list. Only a font with files can get another name. The default font
 * and the saved pages that use it follow.
 *
 * @param {object} font as it was
 * @param {{name: string, author: object, source: string}} details
 * @returns {Promise<object>} the changed font
 * @throws {InstallError}
 */
async function editUserFont(font, { name, author, source }) {
    let fonts = await dp.settings.get('user-fonts');
    let others = [...await dp.font.fetch.available(), ...fonts.filter((other) => other.name !== font.name)];
    let current = await dp.font.getCurrent();
    let installed = await dp.font.fetch.installed();
    let changed = source ? { name, author, source } : { name, author };
    let previous = { 'user-fonts': fonts };
    // One update for everything, so nothing is left with the old name
    let settings = { 'user-fonts': fonts.map((other) => (other.name === font.name ? changed : other)) };

    if ( others.some((other) => isSame(other.name, name)) ) {
        throw new InstallError('listed');
    }
    if ( current.name === font.name ) {
        previous['current-font'] = current;
        settings['current-font'] = { name, author };
    }
    for ( let entry of await dp.font.fetch.pagesUsing(font) ) {
        previous[dp.pages.getKey(entry.address)] = entry.font;
        settings[dp.pages.getKey(entry.address)] = { name, author };
    }

    try {
        await dp.api.storage.sync.set(settings);
    } catch {
        throw new InstallError('not-saved');
    }

    let { [font.name]: faces = [], ...rest } = installed;

    faces = faces.map((face) => ({ ...face, 'font-family': name }));
    if ( name !== font.name ) {
        try {
            await dp.api.storage.local.set({ 'installed-fonts': { ...rest, [name]: faces } });
        } catch {
            await dp.api.storage.sync.set(previous);
            throw new InstallError('not-saved');
        }
    }

    return { ...changed, 'font-faces': faces };
}

/**
 * Removes the files of fonts that are no longer on the user's list.
 */
async function pruneFonts() {
    let names = new Set((await dp.font.fetch.user()).map((font) => font.name));
    let installed = await dp.font.fetch.installed();
    let kept = Object.fromEntries(Object.entries(installed).filter(([name]) => names.has(name)));
    let used = new Set(Object.values(kept).flat().map((face) => face.file));
    let unused = Object.keys(await dp.api.storage.local.get(null))
        .filter((key) => key.startsWith(FILE_PREFIX) && !used.has(key));

    if ( Object.keys(kept).length < Object.keys(installed).length ) {
        await dp.api.storage.local.set({ 'installed-fonts': kept });
    }
    if ( unused.length > 0 ) {
        await dp.api.storage.local.remove(unused);
    }
}

})();
