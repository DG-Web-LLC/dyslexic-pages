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
        pagesUsing: fetchPagesUsing,
        system: fetchSystemFont,
        origins: fetchFontOrigins,
    },
    add: addFont,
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
 * Lists the fonts the user added by name.
 */
function fetchUserFonts() {
    return dp.settings.get('user-fonts');
}

/**
 * Adds a font installed on this computer to the user's list.
 */
async function addUserFont(font) {
    let fonts = await fetchUserFonts();

    if ( !fonts.some((other) => other.name === font.name) ) {
        await dp.settings.set('user-fonts', [...fonts, { name: font.name, author: font.author }]);
    }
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
    await dp.settings.set('user-fonts', fonts.filter((other) => other.name !== font.name));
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
 * Makes a bundled font usable in the current document. The browser only downloads each
 * font-face once some text needs it. Fonts without font-faces are expected to be installed
 * on the system, so there is nothing to add.
 */
function addFont(font) {
    if ( dp.font._loaded[font.name] ) {
        return;
    }
    dp.font._loaded[font.name] = true;

    for ( let face of font['font-faces'] ?? [] ) {
        let src = face.src.map((item) => `url("${dp.api.runtime.getURL(item.url)}") format("${item.format}")`);

        document.fonts.add(new FontFace(face['font-family'], src.join(', '), {
            style: face.style,
            weight: face.weight,
            display: 'swap'
        }));
    }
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
