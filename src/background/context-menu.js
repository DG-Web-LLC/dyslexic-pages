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
            id: MENU_ID + "-sidebar",
            title: dp.browser.local.getMessage("context-menu-side-open"),
            parentId: MENU_ID,
            contexts: [
                "all",
            ],
        },
        action: (info, tab) => {
            browser.sidebarAction.toggle().then(() => {
                browser.sidebarAction.isOpen({
                    windowId: browser.windows.WINDOW_ID_CURRENT
                }).then((isOpen) => {
                    if ( isOpen ) {
                        browser.contextMenus.update(
                            info.menuItemId,
                            {
                                title: dp.browser.local.getMessage("context-menu-side-close")
                            }
                        );
                    } else {
                        browser.contextMenus.update(
                            info.menuItemId,
                            {
                                title: dp.browser.local.getMessage("context-menu-side-open")
                            }
                        );
                    }
                })
            });
        }
    },
    {
        item: {
            id: MENU_ID + "-settings",
            title: dp.browser.local.getMessage("context-menu-settings"),
            parentId: MENU_ID,
            contexts: [
                "all",
            ],
        },
        action: (info, tab) => {
            browser.runtime.openOptionsPage();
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
 * 
 */
function onCreate() {
    
}

/**
 * 
 */
function createMenu() {
    browser.contextMenus.create(getMenuItem(MENU_ID).item, onCreate);

    for ( let key in MENU ) {
        if ( MENU[key].item.id != MENU_ID ) {
            browser.contextMenus.create(MENU[key].item, onCreate);
        }
    }
}

/**
 * 
 * @param {*} info 
 * @param {*} tab 
 */
function onClick(info, tab) {
    let item = getMenuItem(info.menuItemId);

    if ( typeof item !== 'undefined' && typeof item.action === 'function' ) {
        item.action(info, tab);
    }
}

/**
 * 
 * @param {*} err 
 */
function onError(err) {
    console.log(err);
}

browser.contextMenus.onClicked.addListener(onClick);
createMenu();

})();