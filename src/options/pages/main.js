"use strict";

(async () => {

const page = await dp.options.getPage('pages');
const form = page.querySelector('#add-page');
const address = page.querySelector('#page-address');
const status = page.querySelector('#saved-pages-status');
const list = page.querySelector('#saved-pages');
const allSites = page.querySelector('#all-sites');
const empty = page.querySelector('#no-saved-pages');

const DEFAULT = 'default';
const OTHER = 'other';

/**
 * A list of fonts for one entry. The values of real fonts are their position in `fonts`.
 */
function createFontSelect(entry, fonts) {
    let select = document.createElement('select');

    select.setAttribute('aria-label', dp.text('font_for', entry.address));
    select.append(
        new Option(dp.text('font_default'), DEFAULT),
        ...fonts.map((font, index) => new Option(font.name, index)),
        new Option(dp.text('pages_other_font'), OTHER)
    );
    select.value = entry.font ? fonts.findIndex((font) => font.name === entry.font.name) : DEFAULT;
    select.addEventListener('change', async () => {
        let font = select.value === OTHER ? askForFont() : fonts[select.value] ?? null;

        if ( font !== undefined ) {
            try {
                await dp.pages.add(entry.address, font);
                if ( select.value === OTHER ) {
                    await keepFont(font);
                }
                status.textContent = font
                    ? dp.text('pages_font_changed', entry.address, font.name)
                    : dp.text('pages_font_changed_default', entry.address);
            } catch {
                status.textContent = dp.text('save_error');
            }
        }
        await showPages();
    });

    return select;
}

/**
 * Adds a font from this computer to the installed ones on the Fonts page, now that it is used.
 */
async function keepFont(font) {
    if ( await dp.font.canInstall(font.name) && await dp.font.addUser(font) ) {
        document.dispatchEvent(new CustomEvent('font-install', { detail: font }));
    }
}

/**
 * Asks for the name of an installed font. Returns undefined if there is nothing to use.
 */
function askForFont() {
    // Quotes and backslashes would break out of the CSS font name
    let name = prompt(dp.text('pages_other_font_prompt'))?.replace(/["\\]/g, '').trim();

    if ( !name ) {
        return undefined;
    }
    if ( !dp.browser.hasFont(name) ) {
        status.textContent = dp.text('font_not_found', name);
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
    type.textContent = dp.text(dp.pages.isPage(entry.address) ? 'pages_type_page' : 'pages_type_site');
    remove.className = 'text-button';
    remove.textContent = dp.text('pages_remove');
    remove.setAttribute('aria-label', dp.text('pages_remove_label', entry.address));
    remove.addEventListener('click', async () => {
        let index = [...list.children].indexOf(row);

        await dp.pages.remove(entry.address);
        await showPages();
        status.textContent = dp.text('pages_removed', entry.address);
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
        status.textContent = dp.text('pages_invalid');
        return;
    }

    try {
        await dp.pages.add(entry, saved?.font); // Adding it again keeps its font
    } catch {
        status.textContent = dp.text('save_error');
        return;
    }

    await showPages();
    status.textContent = dp.text(dp.pages.isPage(entry) ? 'pages_added_page' : 'pages_added_site', entry);
    address.value = '';
    list.closest('dp-accordion').isOpen = true; // Shows the new entry
});

// Pages can also be saved from the popup while this page is open
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( dp.pages.isChange(changes, area) ) {
        showPages();
    }
});

page.querySelector('#reset-pages').action = () => dp.pages.reset();

await showPages();

})();
