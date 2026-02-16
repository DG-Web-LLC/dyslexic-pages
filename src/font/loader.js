"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

dp.font = {
    _cache: {},
    fetch: {
        local: fetchLocalFont,
        user: fetchUserFont,
        system: fetchSystemFont,
    },
    add: addFont,
    attach: attachFont,
    detect: detachFont,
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

async function addFont(font) {
    if ( !document.fonts.check(`12px ${font.name}`) && typeof font['font-faces'] !== 'undefined' ) {
        for ( let idx in font['font-faces'] ) {
            let fInfo =  font['font-faces'][idx];
            let src = [
                `local("${fInfo['font-family']}")`
            ];

            for ( let key in fInfo['src'] ) {
                let item = fInfo['src'][key];
                let str = `url("${item['url']}")`;

                if ( typeof item['format'] !== 'undefined' ) {
                    str + ` format("${item['format']}")`;
                }

                src.push(str)
            }

            let fontFace = new FontFace(
                fInfo['font-family'],
                src.join(', '),
                {
                    style: fInfo['style'],
                    weight: fInfo['weight']
                }
            );

            await fontFace.load();
            document.fonts.add(fontFace);
        }
    }

    return document.fonts.check(`12px ${font.name}`);
}

async function attachFont(font, element = document) {
    if ( (await dp.font.add(font)) ) {
        element.style.setProperty('fontFamily', font.name, 'important');
    }
}

async function detachFont(element = document) {
    if ( (await dp.font.add(font)) ) {
        element.style.removeProperty('fontFamily'); 
    }
}

})();