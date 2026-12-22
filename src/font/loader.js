"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

// A style at the end of a font's name
const STYLE_NAME = / (regular|plain|book|thin|light|medium|(semi|demi|extra|ultra) ?(bold|light)|bold|heavy|italic|oblique|w\d)$/;

dp.font = {
    _cache: {},
    _loaded: {},
    sampleText: 'AaBbCcDdEeFfGg',
    fetch: {
        local: fetchLocalFont,
        available: fetchAvailableFonts,
        choices: fetchFontChoices,
        user: fetchUserFonts,
        installed: fetchInstalledFonts,
        pagesUsing: fetchPagesUsing,
        system: fetchSystemFont,
        origins: fetchFontOrigins,
    },
    add: addFont,
    unload: unloadFont,
    addUser: addUserFont,
    removeUser: removeUserFont,
    attach: attachFont,
    detach: detachFont,
    showInPage: showInPage,
    getCurrent: getCurrentFont,
    setCurrent: setCurrentFont,
};

async function fetchLocalFont(fontName = null, refresh = false) {
    if ( typeof dp.font._cache.local === 'undefined' ) { dp.font._cache.local = {}; }

    if ( refresh || typeof dp.font._cache.local[fontName] === 'undefined' || dp.obj.isEmpty(dp.font._cache.local) ) {
        let fonts = await (await dp.file.get('/resources/font/fonts.json')).json();

        for (let key in fonts) {
            let value = fonts[key];
            let fontDef = await (await dp.file.get(`/resources/font/${value.def}`)).json();

            if ( refresh || typeof dp.font._cache.local[fontDef.name] === 'undefined' ) {
                dp.font._cache.local[fontDef.name] = fontDef;
            }
        };
    }

    if ( fontName === null ) {
        return dp.font._cache.local;
    }
    else if ( typeof dp.font._cache.local[fontName] !== 'undefined' ) {
        return dp.font._cache.local[fontName];
    }
    else {
        
    }
}

/**
 * Lists the bundled fonts that can be used, leaving out definitions with no font-faces yet.
 */
async function fetchAvailableFonts() {
    let fonts = Object.values(await fetchLocalFont());

    return fonts.filter((font) => font.system || font['font-faces'].length > 0);
}

/**
 * Lists the fonts to offer for a page: the bundled ones, the ones the user added, and any other
 * font already in use as the default or on a saved page. Needs src/pages.js.
 */
async function fetchFontChoices() {
    let fonts = await fetchAvailableFonts();
    let used = [...await fetchUserFonts(), await getCurrentFont(), ...(await dp.pages.list()).map((entry) => entry.font)];

    for ( let font of used ) {
        if ( font && !fonts.some((other) => other.name === font.name) ) {
            fonts.push(font);
        }
    }

    return fonts;
}

/**
 * Lists the fonts the user added, with their font-faces if they have files in this browser.
 */
async function fetchUserFonts() {
    let installed = await fetchInstalledFonts();

    return (await dp.settings.get('user-fonts')).map((font) => ({ ...font, 'font-faces': installed[font.name] ?? [] }));
}

/**
 * The font-faces of each font installed with src/font/install.js, by the font's name.
 */
async function fetchInstalledFonts() {
    return (await dp.api.storage.local.get('installed-fonts'))['installed-fonts'] ?? {};
}

/**
 * Saves the user's list. Font-faces are left out, as synced storage is small.
 */
async function saveUserFonts(fonts) {
    await dp.settings.set('user-fonts', fonts.map(({ name, author, source }) => (source ? { name, author, source } : { name, author })));
}

/**
 * Adds a font to the user's list. It is either installed on this computer, or its files are
 * saved by src/font/install.js.
 *
 * @returns {Promise<boolean>} false if it was already on the list
 */
async function addUserFont(font) {
    let fonts = await fetchUserFonts();

    if ( fonts.some((other) => other.name.toLowerCase() === font.name.toLowerCase()) ) {
        return false;
    }
    await saveUserFonts([...fonts, font]);

    return true;
}

/**
 * Finds the saved pages that have this font as their own. Needs src/pages.js.
 */
async function fetchPagesUsing(font) {
    return (await dp.pages.list()).filter((entry) => entry.font?.name === font.name);
}

/**
 * Removes a font from the user's list. Anything that used it goes back to the default font.
 */
async function removeUserFont(font) {
    let fonts = await fetchUserFonts();

    for ( let entry of await fetchPagesUsing(font) ) {
        await dp.pages.add(entry.address);
    }
    if ( (await getCurrentFont()).name === font.name ) {
        await dp.settings.reset('current-font');
    }
    await saveUserFonts(fonts.filter((other) => other.name !== font.name));
}

async function fetchSystemFont(fontName = null, refresh = false) {
    if ( typeof dp.font._cache.system === 'undefined' ) { dp.font._cache.system = {}; }

    if ( refresh || typeof dp.font._cache.system[fontName] === 'undefined' || dp.obj.isEmpty(dp.font._cache.system) ) {
        let fontList = await dp.browser.fontSettings.getFontList();

        for (let idx in fontList) {
            let font = fontList[idx];

            if ( refresh || typeof dp.font._cache.system[font.displayName] === 'undefined' ) {
                font.name = font.displayName;
                font.author = { name: "", link: "" };

                dp.font._cache.system[font.displayName] = font;
            }
        }
    }

    if ( fontName === null ) {
        return dp.font._cache.system;
    }
    else if ( typeof dp.font._cache.system[fontName] !== 'undefined' ) {
        return dp.font._cache.system[fontName];
    }
    else {
        
    }
}

/**
 * Lists what a font normally comes with, such as Windows or Microsoft Office. The list is empty
 * if it is not known. The names are in resources/font/font-origins.json.
 *
 * @returns {Promise<{product: string, optional: boolean}[]>}
 */
async function fetchFontOrigins(fontName) {
    dp.font._cache.origins ??= dp.file.get('/resources/font/font-origins.json')
        .then((response) => response.json())
        .then((origins) => origins.map((origin) => ({
            product: origin.product,
            optional: origin.optional ?? false,
            fonts: new Set(origin.fonts.map((name) => name.toLowerCase()))
        })));

    let origins = await dp.font._cache.origins;
    let name = fontName.toLowerCase();
    let found = [];

    // Some systems list each style as a font, such as "Avenir Next Bold". Then look for "Avenir Next".
    while ( found.length === 0 && name !== '' ) {
        found = origins.filter((origin) => origin.fonts.has(name));

        let shorter = name.replace(STYLE_NAME, '');

        if ( shorter === name ) {
            break;
        }
        name = shorter;
    }

    return found;
}

/**
 * Reads the files of an installed font. Each one is only read once, even if several faces use it.
 *
 * @returns {Promise<Map<string, Uint8Array>>} by the file's key in local storage
 */
async function fetchFiles(faces) {
    let files = await dp.api.storage.local.get([...new Set(faces.map((face) => face.file))]);

    return new Map(Object.entries(files).map(([key, text]) => [key, Uint8Array.from(atob(text), (char) => char.charCodeAt(0))]));
}

/**
 * Makes a bundled or installed font usable in the current document. The browser only downloads
 * each bundled font-face once some text needs it. Fonts without font-faces are expected to be on
 * the system, so there is nothing to add.
 */
async function addFont(font) {
    let faces = font['font-faces'] ?? [];

    if ( faces.length === 0 || dp.font._loaded[font.name] ) {
        return;
    }

    let loaded = dp.font._loaded[font.name] = [];
    let files = faces.some((face) => face.file) ? await fetchFiles(faces) : new Map();

    for ( let face of faces ) {
        // The data itself is used for files, as a website's rules could block any address for it
        let src = face.file
            ? files.get(face.file)
            : face.src.map((item) => `url("${dp.api.runtime.getURL(item.url)}") format("${item.format}")`).join(', ');

        if ( src && dp.font._loaded[font.name] === loaded ) {
            let fontFace = new FontFace(face['font-family'], src, {
                style: face.style ?? 'normal',
                weight: face.weight ?? 'normal',
                unicodeRange: face['unicode-range'] ?? 'U+0-10FFFF',
                display: 'swap'
            });

            loaded.push(fontFace);
            document.fonts.add(fontFace);
        }
    }
}

/**
 * Undoes addFont, so another font can use the name.
 */
function unloadFont(font) {
    dp.font._loaded[font.name]?.forEach((face) => document.fonts.delete(face));
    delete dp.font._loaded[font.name];
}

/**
 * Shows the whole page in the given font, using the rules in src/content/main.css.
 */
function attachFont(font) {
    dp.font.add(font);
    document.documentElement.style.setProperty('--dyslexic-pages-font', `"${font.name}"`);
    document.documentElement.setAttribute('data-dyslexic-pages', '');
}

function detachFont() {
    document.documentElement.removeAttribute('data-dyslexic-pages');
    document.documentElement.style.removeProperty('--dyslexic-pages-font');
}

/**
 * Shows one of the extension's own pages in the given font.
 */
function showInPage(font) {
    document.documentElement.style.setProperty('--current-font', `"${font.name}"`);
}

function getCurrentFont() {
    return dp.settings.get('current-font');
}

/**
 * Saves the selected font. Only the name and author are kept, as synced storage is small.
 */
async function setCurrentFont(font) {
    await dp.settings.set('current-font', { name: font.name, author: font.author });
}

})();
