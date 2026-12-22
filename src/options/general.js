"use strict";

(async () => {

const page = document.querySelector('#general-page');
const themes = page.querySelectorAll('input[name="theme"]');

themes.forEach((option) => {
    option.addEventListener('change', () => dp.settings.set('theme', option.value));
});

page.querySelector('#reset').addEventListener('click', async () => {
    if ( confirm('Reset your font and theme, and clear your saved pages?') ) {
        await dp.settings.reset();
        location.reload();
    }
});

async function showSettings() {
    let theme = await dp.settings.get('theme');

    themes.forEach((option) => { option.checked = option.value === theme; });
}

// Settings can also change from the popup while this page is open
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( area === 'sync' ) {
        showSettings();
    }
});

document.querySelectorAll('.version').forEach((element) => {
    element.textContent = dp.api.runtime.getManifest().version;
});
document.querySelector('#browser-details').textContent = navigator.userAgent;

await showSettings();

})();
