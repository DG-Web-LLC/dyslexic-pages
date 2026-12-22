"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

dp.font = {
    _cache: {},
    _loaded: {},
    fetch: {
        local: fetchLocalFont,
        available: fetchAvailableFonts,
        user: fetchUserFont,
        system: fetchSystemFont,
    },
    add: addFont,
    attach: attachFont,
    detach: detachFont,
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

async function fetchUserFont(fontName = null, refresh = false) {
    if ( typeof dp.font._cache.user === 'undefined' ) { dp.font._cache.user = {}; }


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
 * Loads a bundled font into the current document. Fonts without font-faces are
 * expected to be installed on the system, so there is nothing to load.
 */
function addFont(font) {
    dp.font._loaded[font.name] ??= Promise.all((font['font-faces'] ?? []).map(async (face) => {
        let src = face.src.map((item) => `url("${dp.api.runtime.getURL(item.url)}") format("${item.format}")`);
        let fontFace = new FontFace(face['font-family'], src.join(', '), {
            style: face.style,
            weight: face.weight
        });

        document.fonts.add(await fontFace.load());
    }));

    return dp.font._loaded[font.name];
}

async function attachFont(font, element = document.documentElement) {
    await dp.font.add(font);
    element.style.setProperty('font-family', `"${font.name}"`, 'important');
}

function detachFont(element = document.documentElement) {
    element.style.removeProperty('font-family');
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
