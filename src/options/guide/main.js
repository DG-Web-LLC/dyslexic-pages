"use strict";

/**
 * Fills in the guide. Its pages only have text and pictures of the app, so they share this script.
 * index.html lists them in reading order, which decides the button to the next one.
 */
(async () => {

const elements = [...document.querySelectorAll('[data-parent="guide"]')];

/**
 * Pictures of the app use its own components, so they always look like it. They are inside an
 * inert form, which keeps their switches apart from the real ones.
 */
async function drawModels(page) {
    let fonts = await dp.font.fetch.local();

    page.querySelectorAll('.model-card').forEach((place) => {
        let card = document.createElement('dp-font-card');
        let name = place.dataset.font;

        card.setAttribute(place.dataset.type, '');
        card.font = fonts[name] ?? { name, author: { name: '', link: '' } };
        card.checked = 'on' in place.dataset;
        place.replaceWith(card);
    });
    page.querySelectorAll('.model dp-toggle[data-on]').forEach((toggle) => { toggle.checked = true; });
}

function createButton(id, text) {
    let row = document.createElement('p');
    let link = document.createElement('a');

    link.className = 'text-button';
    link.href = `#${id}`;
    link.textContent = text;
    row.append(link);

    return row;
}

await dp.options.getPage('guide');

const pages = await Promise.all(elements.map((element) => dp.options.getPage(element.id)));

for ( let [index, page] of pages.entries() ) {
    let content = page.querySelector('.text-page');
    let next = pages[index + 1];

    content.prepend(createButton('guide', dp.text('guide_back')));
    if ( next ) {
        let row = createButton(next.id, dp.text('guide_next', next.querySelector('h1').textContent));

        row.className = 'guide-next';
        content.append(row);
    }
    await drawModels(page);
}

})();
