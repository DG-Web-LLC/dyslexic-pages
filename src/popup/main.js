"use strict";

(async () => {

const body = document.querySelector('.body');
const preview = document.querySelector('#preview');

document.querySelector('#options-page').addEventListener('click', () => dp.api.runtime.openOptionsPage());
document.querySelector('#help-page').addEventListener('click', async () => {
    await dp.api.tabs.create({ url: dp.api.runtime.getURL('/src/options/index.html#support-page') });
    window.close();
});
preview.addEventListener('input', () => dp.fontCard.setText(preview.value));

const current = await dp.font.getCurrent();
const fonts = await dp.font.fetch.available();

// A system or typed font chosen on the options page is not one of the bundled fonts
if ( !fonts.some((font) => font.name === current.name) ) {
    fonts.unshift(current);
}

dp.fontCard.showCurrent(current);

for ( let font of fonts ) {
    body.append(await dp.fontCard.create('font-card', font, font.name === current.name));
}

})();
