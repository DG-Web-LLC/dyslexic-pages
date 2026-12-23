"use strict";

(async () => {

const body = document.querySelector('.body');
const preview = document.querySelector('#preview');

document.querySelector('#options-page').addEventListener('click', () => dp.api.runtime.openOptionsPage());
document.querySelector('#help-page').addEventListener('click', async () => {
    let report = dp.popup.getReport();

    // Session storage is only kept in memory, and the Support page clears it
    if ( report ) {
        await dp.api.storage.session.set({ report });
    } else {
        await dp.api.storage.session.remove('report');
    }
    await dp.api.tabs.create({ url: dp.api.runtime.getURL('/src/options/index.html#support') });
    window.close();
});

if ( dp.browser.sidebar ) {
    let button = document.querySelector('#sidebar');
    let [tab] = await dp.api.tabs.query({ active: true, currentWindow: true });

    button.hidden = false;
    // Browsers only allow this directly after a click, so the tab is looked up first
    button.addEventListener('click', async () => {
        await dp.browser.sidebar.toggle(tab);
        window.close();
    });
}

preview.addEventListener('input', () => {
    body.querySelectorAll('dp-font-card').forEach((card) => { card.text = preview.value; });
});
body.addEventListener('font-select', (event) => dp.popup.selectFont(event.detail));

for ( let font of await dp.font.fetch.choices() ) {
    let card = document.createElement('dp-font-card');

    card.setAttribute('compact', '');
    card.font = font;
    card.text = preview.value;
    body.append(card);
}

dp.popup.showSelected();

})();
