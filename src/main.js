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

/**
 * Whether the Support page shows the report form, and Help in the popup fills it in. It is off until
 * the website can receive reports. See src/options/support/main.js for what to do before turning it on.
 */
dp.canReport = false;

/**
 * The WebExtension API: `browser` in Firefox and Safari, `chrome` in Chrome and Edge.
 * Checking runtime.id avoids mistaking a page element with id="browser" for the API.
 */
dp.api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome;

dp.browser.local = dp.api.i18n ?? {};

if ( typeof dp.browser.local.getMessage !== 'function' ) {
    dp.browser.local.getMessage = (messageName, substitutions) => {
        // TODO: Add local to cache messages.json based on current language
        //       then fetch message based on key

        return "Not Implemented!";
    }
}

/**
 * Checks whether the browser can display a font. document.fonts.check() can report missing
 * fonts as available, so text widths are compared instead: a missing font falls back and
 * measures the same as the fallback.
 */
dp.browser.hasFont = (name) => {
    dp._cache.canvas ??= document.createElement('canvas').getContext('2d');

    let measure = (family) => {
        dp._cache.canvas.font = `72px ${family}`;
        return dp._cache.canvas.measureText('mmMwWLliI0O&1').width;
    };

    return ['monospace', 'serif'].some((fallback) => measure(`"${name}", ${fallback}`) !== measure(fallback));
}

dp.browser.fontSettings = dp.api.fontSettings ?? {};

// Only Chrome and Edge can list installed fonts. Elsewhere, look for well known ones.
if ( typeof dp.browser.fontSettings.getFontList !== 'function' ) {
    dp.browser.fontSettings.getFontList = async () => {
        dp._cache.sysFontList ??= (await Promise.all(['windows', 'apple', 'linux'].map(
            async (system) => (await dp.file.get(`/resources/font/${system}-fonts.json`)).json()
        ))).flat().filter((font) => dp.browser.hasFont(font.displayName));

        return dp._cache.sysFontList;
    }
}

/**
 * Sidebar support differs per browser. `toggle` must be called directly from a user action.
 * It resolves to true/false when the open state is known, otherwise undefined.
 * `dp.browser.sidebar` is null where there is no sidebar (Safari, and content scripts).
 */
dp.browser.sidebar = null;

if ( typeof dp.api.sidebarAction?.toggle === 'function' ) {
    // Firefox
    dp.browser.sidebar = {
        toggle: async () => {
            await dp.api.sidebarAction.toggle();
            return dp.api.sidebarAction.isOpen({ windowId: dp.api.windows.WINDOW_ID_CURRENT });
        }
    };
} else if ( typeof dp.api.sidePanel?.open === 'function' ) {
    // Chrome and Edge: opens only, the user closes the panel from its own button
    dp.browser.sidebar = {
        toggle: async (tab) => {
            await dp.api.sidePanel.open({ windowId: tab.windowId });
        }
    };
}

dp.file.get = async (url) => {
    let extUrl = dp.api.runtime.getURL(url);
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
