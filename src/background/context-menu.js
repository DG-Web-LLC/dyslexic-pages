"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

const MENU_ID = "dp-root-menu-item";

/**
 * 
 */
const MENU = [
    {
        item: {
            id: MENU_ID,
            title: dp.browser.local.getMessage("name"),
            contexts: [
                "all",
            ],
        }
    },
    {
        item: {
            id: MENU_ID + "-ruler",
            title: dp.browser.local.getMessage("context_menu_ruler"),
            parentId: MENU_ID,
            contexts: ["page", "frame", "selection", "link", "editable", "image", "video", "audio"],
            documentUrlPatterns: ["http://*/*", "https://*/*", "file:///*"],
        },
        action: async (info) => {
            let { site, reading } = await dp.reading.find(info.pageUrl);

            await dp.reading.set(site, { ...reading, ruler: !reading.ruler });
        }
    },
    {
        item: {
            id: MENU_ID + "-sidebar",
            title: dp.browser.local.getMessage("context_menu_side_open"),
            parentId: MENU_ID,
            contexts: [
                "all",
            ],
        },
        isSupported: () => dp.browser.sidebar !== null,
        action: async (info, tab) => {
            let isOpen = await dp.browser.sidebar.toggle(tab);

            if ( typeof isOpen === 'boolean' ) {
                await dp.api.contextMenus.update(info.menuItemId, {
                    title: dp.browser.local.getMessage(isOpen ? "context_menu_side_close" : "context_menu_side_open")
                });
            }
        }
    },
    {
        item: {
            id: MENU_ID + "-settings",
            title: dp.browser.local.getMessage("context_menu_settings"),
            parentId: MENU_ID,
            contexts: [
                "all",
            ],
        },
        action: (info, tab) => {
            return dp.api.runtime.openOptionsPage();
        }
    },
]

/**
 * 
 * @param {string|number} id 
 * 
 * @returns 
 */
function getMenuItem(id) {
    return MENU.find(x => x.item.id == id);
}

/**
 * Menu creation reports failure through runtime.lastError rather than by throwing.
 */
function onCreate() {
    if ( dp.api.runtime.lastError ) {
        onError(dp.api.runtime.lastError);
    }
}

/**
 * Rebuilds the menu, or only removes it if it is turned off in the settings. Parents must appear
 * before their children in MENU.
 */
async function createMenu() {
    let isOn = await dp.settings.get('context-menu');

    await dp.api.contextMenus.removeAll();

    if ( !isOn ) {
        return;
    }

    for ( let entry of MENU ) {
        if ( entry.isSupported?.() ?? true ) {
            dp.api.contextMenus.create(entry.item, onCreate);
        }
    }
}

let lastUpdate = Promise.resolve();

/**
 * Updates one at a time, as two at once would add the same items twice.
 */
function updateMenu() {
    lastUpdate = lastUpdate.then(createMenu).catch(onError);
}

/**
 * 
 * @param {*} info 
 * @param {*} tab 
 */
function onClick(info, tab) {
    let item = getMenuItem(info.menuItemId);

    if ( typeof item !== 'undefined' && typeof item.action === 'function' ) {
        item.action(info, tab).catch(onError);
    }
}

/**
 * 
 * @param {*} err 
 */
function onError(err) {
    console.log(err);
}

// Mobile browsers have no context menus.
if ( dp.api.contextMenus ) {
    // The background script is restarted often, so the menu is only built when needed.
    dp.api.contextMenus.onClicked.addListener(onClick);
    dp.api.runtime.onInstalled.addListener(updateMenu);
    dp.api.runtime.onStartup.addListener(updateMenu);
    dp.api.storage.onChanged.addListener((changes, area) => {
        if ( area === 'sync' && 'context-menu' in changes ) {
            updateMenu();
        }
    });
}

})();
