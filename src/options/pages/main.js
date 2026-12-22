"use strict";

(async () => {

const page = await dp.options.getPage('pages');
const form = page.querySelector('#add-page');
const address = page.querySelector('#page-address');
const status = page.querySelector('#saved-pages-status');
const list = page.querySelector('#saved-pages');
const allSites = page.querySelector('#all-sites');
const empty = page.querySelector('#no-saved-pages');
const SAVE_ERROR = 'This could not be saved. The address may be too long, or your list may be full.';

const DEFAULT = 'default';
const OTHER = 'other';

/**
 * A list of fonts for one entry. The values of real fonts are their position in `fonts`.
 */
function createFontSelect(entry, fonts) {
    let select = document.createElement('select');

    select.setAttribute('aria-label', `Font for ${entry.address}`);
    select.append(
        new Option('Default font', DEFAULT),
        ...fonts.map((font, index) => new Option(font.name, index)),
        new Option('Other font…', OTHER)
    );
    select.value = entry.font ? fonts.findIndex((font) => font.name === entry.font.name) : DEFAULT;
    select.addEventListener('change', async () => {
        let font = select.value === OTHER ? askForFont() : fonts[select.value] ?? null;

        if ( font !== undefined ) {
            try {
                await dp.pages.add(entry.address, font);
                status.textContent = `${entry.address} now uses ${font?.name ?? 'the default font'}`;
            } catch {
                status.textContent = SAVE_ERROR;
            }
        }
        await showPages();
    });

    return select;
}

/**
 * Asks for the name of an installed font. Returns undefined if there is nothing to use.
 */
function askForFont() {
    // Quotes and backslashes would break out of the CSS font name
    let name = prompt('Type the name of a font installed on this computer')?.replace(/["\\]/g, '').trim();

    if ( !name ) {
        return undefined;
    }
    if ( !dp.browser.hasFont(name) ) {
        status.textContent = `No font named "${name}" was found.`;
        return undefined;
    }

    return { name, author: { name: '', link: '' } };
}

function createRow(entry, fonts) {
    let row = document.createElement('li');
    let name = document.createElement('span');
    let type = document.createElement('span');
    let remove = document.createElement('button');

    row.dataset.address = entry.address;
    name.className = 'address';
    name.textContent = entry.address;
    type.className = 'type';
    type.textContent = dp.pages.isPage(entry.address) ? 'One page' : 'Whole website';
    remove.className = 'text-button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${entry.address}`);
    remove.addEventListener('click', async () => {
        let index = [...list.children].indexOf(row);

        await dp.pages.remove(entry.address);
        await showPages();
        status.textContent = `Removed ${entry.address}`;
        // The button is gone, so keyboard users continue from the next one
        (list.children[Math.min(index, list.children.length - 1)]?.querySelector('button') ?? address).focus();
    });
    row.append(name, type, createFontSelect(entry, fonts), remove);

    return row;
}

/**
 * Draws the list again, keeping keyboard focus on the same control.
 */
async function showPages() {
    let entries = await dp.pages.list();

    let fonts = await dp.font.fetch.choices();

    allSites.checked = await dp.pages.isAllSites();

    let focused = list.contains(document.activeElement) ? document.activeElement : null;
    let address = focused?.closest('li').dataset.address;

    list.replaceChildren(...entries.map((entry) => createRow(entry, fonts)));
    [...list.children].find((row) => row.dataset.address === address)?.querySelector(focused.localName).focus();
    empty.hidden = entries.length > 0;
}

allSites.addEventListener('change', () => dp.pages.setAllSites(allSites.checked));

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    let entry = dp.pages.fromText(address.value);
    let saved = (await dp.pages.list()).find((other) => other.address === entry);

    if ( entry === null ) {
        status.textContent = 'Type a web address, such as example.com';
        return;
    }

    try {
        await dp.pages.add(entry, saved?.font); // Adding it again keeps its font
    } catch {
        status.textContent = SAVE_ERROR;
        return;
    }

    await showPages();
    status.textContent = `Added ${entry} (${dp.pages.isPage(entry) ? 'one page' : 'whole website'})`;
    address.value = '';
});

// Pages can also be saved from the popup while this page is open
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( dp.pages.isChange(changes, area) ) {
        showPages();
    }
});

await showPages();

})();
