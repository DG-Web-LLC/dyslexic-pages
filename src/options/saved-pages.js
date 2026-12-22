"use strict";

(async () => {

const form = document.querySelector('#add-page');
const address = document.querySelector('#page-address');
const status = document.querySelector('#saved-pages-status');
const list = document.querySelector('#saved-pages');
const empty = document.querySelector('#no-saved-pages');

function createRow(entry) {
    let row = document.createElement('li');
    let name = document.createElement('span');
    let type = document.createElement('span');
    let remove = document.createElement('button');

    name.className = 'address';
    name.textContent = entry;
    type.className = 'type';
    type.textContent = dp.pages.isPage(entry) ? 'One page' : 'Whole website';
    remove.className = 'text-button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${entry}`);
    remove.addEventListener('click', async () => {
        let index = [...list.children].indexOf(row);

        await dp.pages.remove(entry);
        await showPages();
        status.textContent = `Removed ${entry}`;
        // The button is gone, so keyboard users continue from the next one
        (list.children[Math.min(index, list.children.length - 1)]?.querySelector('button') ?? address).focus();
    });
    row.append(name, type, remove);

    return row;
}

async function showPages() {
    let entries = await dp.pages.list();

    list.replaceChildren(...entries.map(createRow));
    empty.hidden = entries.length > 0;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    let entry = dp.pages.fromText(address.value);

    if ( entry === null ) {
        status.textContent = 'Type a web address, such as example.com';
        return;
    }

    try {
        await dp.pages.add(entry);
    } catch {
        status.textContent = 'This could not be saved. The address may be too long, or your list may be full.';
        return;
    }

    await showPages();
    status.textContent = `Added ${entry} (${dp.pages.isPage(entry) ? 'one page' : 'whole website'})`;
    address.value = '';
});

// Pages can also be saved from the popup while this page is open
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( dp.pages.isChange(changes, area) && !list.contains(document.activeElement) ) {
        showPages();
    }
});

await showPages();

})();
