"use strict";

/**
 * This file is front loaded to ensure that the Web API Calls utitlized by this application
 * are in context and provide pollyfill data if they are not.
 */
var dp = {
    _cache: {},
    browser: {},
    file: {},
    obj: {},
};

if ( typeof browser.i18n !== 'undefined' ) {
    dp.browser.local = browser.i18n;
} else if (typeof chrome.i18n !== 'undefined' ) {
    dp.browser.local = chrome.i18n;
} else {
    dp.browser.local = {};
}

if ( typeof dp.browser.local.getMessage !== 'function' ) {
    dp.browser.local.getMessage = (messageName, substitutions) => {
        // TODO: Add local to cache messages.json based on current language
        //       then fetch message based on key

        return "Not Implemented!";
    }
}

if ( typeof browser.fontSettings !== 'undefined' ) {
    dp.browser.fontSettings = browser.fontSettings;
} else if ( typeof chrome.fontSettings !== 'undefined' ) {
    dp.browser.fontSettings = chrome.fontSettings;
} else {
    dp.browser.fontSettings = {};
}

if ( typeof dp.browser.fontSettings.getFontList !== 'function' ) {
    dp.browser.fontSettings.getFontList = async () => {
        if ( typeof dp._cache.sysFontList ==='undefined' ) {
            let fontNames = [];
            let windowsList = await (await dp.file.get("/resources/font/windows-fonts.json")).json();
            let appleList = await (await dp.file.get("/resources/font/apple-fonts.json")).json();

            for ( let idx in windowsList ) {
                let font = windowsList[idx];

                if ( document.fonts.check(`12px '${font.displayName}'`) ) {
                    fontNames.push(font);
                }
            }
            for ( let idx in appleList ) {
                let font = appleList[idx];

                if ( document.fonts.check(`12px '${font.displayName}'`) ) {
                    fontNames.push(font);
                }
            }

            dp._cache.sysFontList = fontNames;
        }

        console.log(dp._cache.sysFontList);

        return dp._cache.sysFontList;
    }
}


dp.file.get = async (url) => {
    let extUrl = browser.runtime.getURL(url);
    let response;
    
    try {
        response = await fetch(extUrl);

        if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
        }
    } catch (err) {
        console.error(err.message);
    }

    return response;
}

dp.obj.isEmpty = (obj) => {
    return Object.keys(obj).length === 0;
}