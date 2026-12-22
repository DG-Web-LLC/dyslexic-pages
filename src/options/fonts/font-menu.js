"use strict";

/**
 * The windows opened from the menu of a font the user added: edit it, add it to a page, or remove
 * it from pages. Removing the font itself is in main.js.
 */
(async () => {

const page = await dp.options.getPage('fonts');
const status = page.querySelector('#font-status');
let font = null; // The font whose window is open

/* Edit */

page.addEventListener('font-edit', async (event) => {
    let changed = await document.querySelector('dp-font-editor').open(event.detail);

    if ( changed ) {
        status.textContent = dp.text('font_edited', changed.name);
    }
});

/* Add to a page */

const add = page.querySelector('#add-font-page');
const addAddress = add.querySelector('#font-page-address');
const addStatus = add.querySelector('[role="status"]');

page.addEventListener('font-page-add', async (event) => {
    font = event.detail;
    addAddress.value = '';
    addStatus.textContent = '';
    add.querySelector('datalist').replaceChildren(...(await dp.pages.list()).map(({ address }) => new Option('', address)));
    add.open(dp.text('font_page_add_title', font.name));
});
add.querySelector('form').addEventListener('submit', async (event) => {
    event.preventDefault();

    let address = dp.pages.fromText(addAddress.value);

    if ( address === null ) {
        addStatus.textContent = dp.text('pages_invalid');
        return;
    }
    try {
        await dp.pages.add(address, font);
        add.close();
        status.textContent = dp.text('pages_font_changed', address, font.name);
    } catch {
        addStatus.textContent = dp.text('save_error');
    }
});

/* Remove from pages */

const remove = page.querySelector('#remove-font-page');
const removeList = remove.querySelector('.choices');
const removeButton = remove.querySelector('button:not([data-close])');
const removeStatus = remove.querySelector('[role="status"]');
const getChosen = () => [...removeList.querySelectorAll('input:checked')].map((input) => input.value);

page.addEventListener('font-page-remove', async (event) => {
    font = event.detail;

    let entries = await dp.font.fetch.pagesUsing(font);

    removeList.replaceChildren(...entries.map(({ address }) => {
        let label = document.createElement('label');
        let input = document.createElement('input');

        input.type = 'checkbox';
        input.value = address;
        label.append(input, address);

        return label;
    }));
    remove.querySelector('.none').hidden = entries.length > 0;
    remove.querySelector('.help').hidden = entries.length === 0;
    removeButton.hidden = entries.length === 0;
    removeButton.disabled = true;
    removeStatus.textContent = '';
    remove.open(dp.text('font_page_remove_title', font.name));
});
removeList.addEventListener('change', () => { removeButton.disabled = getChosen().length === 0; });
remove.querySelector('form').addEventListener('submit', async (event) => {
    event.preventDefault();

    let addresses = getChosen();

    try {
        for ( let address of addresses ) {
            await dp.pages.remove(address);
        }
        remove.close();
        status.textContent = dp.text('font_page_removed', font.name, new Intl.ListFormat(document.documentElement.lang).format(addresses));
    } catch {
        removeStatus.textContent = dp.text('save_error');
    }
});

})();
