"use strict";

(async () => {

// Leaves XML and image documents alone.
if ( !(document.documentElement instanceof HTMLElement) ) {
    return;
}

function apply(font) {
    // A synced font may not be installed on this computer. Keep the page's own fonts then.
    if ( font && (font['font-faces'].length > 0 || dp.browser.hasFont(font.name)) ) {
        dp.font.attach(font);
    } else {
        dp.font.detach();
    }
}

dp.api.storage.onChanged.addListener((changes, area) => {
    if ( area === 'local' && 'page-font' in changes ) {
        apply(changes['page-font'].newValue);
    }
});

apply((await dp.api.storage.local.get('page-font'))['page-font']);

})();
