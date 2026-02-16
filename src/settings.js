"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

dp.settings = {
    _cache: {},
    set: setSetting,
    get: getSetting,
};

async function getSetting(name) {
    if ( typeof dp.settings._cache.default === 'undefined' ) {
        dp.settings._cache.default = await (await dp.file.get('/resources/defaults.json')).json();
    }
    
    
}
async function setSetting(name, value) {

}

})();
