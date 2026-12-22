"use strict";

(async () => {

const body = document.querySelector('.body');
const preview = document.querySelector('#preview');

document.querySelector('#options-page').addEventListener('click', () => dp.api.runtime.openOptionsPage());
document.querySelector('#help-page').addEventListener('click', async () => {
    await dp.api.tabs.create({ url: dp.api.runtime.getURL('/src/options/index.html#support') });
    window.close();
});
preview.addEventListener('input', () => dp.fontCard.setText(preview.value));

for ( let font of await dp.font.fetch.choices() ) {
    body.append(await dp.fontCard.create('font-card', font, { onSelect: dp.popup.selectFont }));
}

dp.popup.showSelected();

})();
