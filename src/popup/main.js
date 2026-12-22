"use strict";

(async () => {

const body = document.querySelector('.body');
const preview = document.querySelector('#preview');
const enabled = document.querySelector('#enabled');

function updateEnabledTooltip() {
    enabled.parentElement.dataset.tooltip = enabled.checked ? 'Turn Off' : 'Turn On';
}

document.querySelector('#options-page').addEventListener('click', () => dp.api.runtime.openOptionsPage());
preview.addEventListener('input', () => dp.fontCard.setText(preview.value));

enabled.checked = await dp.settings.get('enabled');
updateEnabledTooltip();
enabled.addEventListener('change', () => {
    updateEnabledTooltip();
    return dp.settings.set('enabled', enabled.checked);
});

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
