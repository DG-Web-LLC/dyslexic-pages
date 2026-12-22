"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

/**
 * Passes messages between a page and the frames inside it. A frame cannot see the address of
 * the page it is in, so the page decides and its frames follow. See src/content/main.js.
 */
dp.api.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if ( message.type === 'get-frame-state' ) {
        dp.api.tabs.sendMessage(sender.tab.id, { type: 'get-page-state' }, { frameId: 0 })
            .then(sendResponse, () => sendResponse(null));

        return true; // Keeps the channel open for the response
    }
    if ( message.type === 'page-changed' ) {
        // Fails if the tab has just closed
        dp.api.tabs.sendMessage(sender.tab.id, { type: 'set-frame-state', applied: message.applied, fontName: message.fontName }).catch(() => {});
    }
});
