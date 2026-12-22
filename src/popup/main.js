"use strict";

(async () => {

const body = document.querySelector('.body');
const preview = document.querySelector('#preview');
const enabled = document.querySelector('#enabled');

document.querySelector('#options-page').addEventListener('click', () => dp.api.runtime.openOptionsPage());
preview.addEventListener('input', () => dp.fontCard.setText(preview.value));

enabled.checked = await dp.settings.get('enabled');
enabled.addEventListener('change', () => dp.settings.set('enabled', enabled.checked));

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
