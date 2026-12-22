"use strict";

(async () => {

const page = await dp.options.getPage('fonts');
const fontsPage = page.querySelector('#fonts-page');
const appFonts = fontsPage.querySelector('#app-fonts');
const otherFonts = fontsPage.querySelector('#other-fonts');
const sysFonts = fontsPage.querySelector('#sys-fonts');
const loadButton = fontsPage.querySelector('#load-sys-fonts');
const loadAnimation = fontsPage.querySelector('#loading-sys-fonts-icon');
const preview = fontsPage.querySelector('#font-preview');
const previewTitle = fontsPage.querySelector('#font-preview-title');

// The tile of every font shown, by name in lower case. Two tiles for one font would share a selection.
const tiles = new Map();
let previewed = null; // The key in `tiles` of the font shown in the preview box, if one is chosen

async function addFonts(fonts, container) {
    let current = await dp.font.getCurrent();

    for ( let font of fonts ) {
        let key = font.name.toLowerCase();

        if ( tiles.has(key) ) {
            continue;
        }

        let tile = document.createElement('dp-font-card');

        tile.toggleAttribute('removable', container === otherFonts);
        tile.toggleAttribute('previewable', true);
        tile.font = font;
        tile.text = preview.value;
        tile.checked = font.name === current.name;
        tile.previewed = key === previewed;
        tiles.set(key, tile);
        container.append(tile);
    }
}

/**
 * Names the font the preview box is shown in: the chosen one, or else the font in use.
 */
async function showPreviewName() {
    let current = await dp.font.getCurrent();

    previewTitle.textContent = dp.text('fonts_preview', tiles.get(previewed)?.font.name ?? current.name);
}

/**
 * Shows the text in the preview box in this font, or in the page's own font if it is null.
 */
function setPreviewFont(font) {
    previewed = font?.name.toLowerCase() ?? null;
    tiles.forEach((tile, key) => { tile.previewed = key === previewed; });

    if ( font ) {
        preview.style.setProperty('font-family', `"${font.name}"`, 'important');
    } else {
        preview.style.removeProperty('font-family');
    }
    showPreviewName();
}

/**
 * Removes a font the user added, after asking if any saved page uses it.
 */
async function removeFont(font) {
    if ( (await dp.font.fetch.pagesUsing(font)).length > 0 && !confirm(dp.text('fonts_remove_confirm', font.name)) ) {
        return;
    }

    await dp.font.removeUser(font);
    tiles.get(font.name.toLowerCase()).remove();
    tiles.delete(font.name.toLowerCase());
    if ( previewed === font.name.toLowerCase() ) {
        setPreviewFont(null);
    }

    // Shows which font took over, if this was the default one
    let current = await dp.font.getCurrent();
    let currentTile = tiles.get(current.name.toLowerCase());

    if ( currentTile ) {
        currentTile.checked = true;
    }
    dp.font.showInPage(current);
    showPreviewName();
    updateSearch();
    searchStatus.textContent = dp.text('fonts_removed', font.name);
    searchName.focus(); // The button is gone, so keyboard users continue from here
}

preview.placeholder = dp.font.sampleText; // The cards also show this until something is typed
preview.addEventListener('input', () => {
    tiles.forEach((tile) => { tile.text = preview.value; });
    searchPreview.textContent = preview.value.trim() || dp.font.sampleText;
});
fontsPage.addEventListener('font-select', async (event) => {
    await dp.font.setCurrent(event.detail);
    dp.font.showInPage(event.detail);
    showPreviewName();
});
fontsPage.addEventListener('font-preview', (event) => {
    setPreviewFont(event.target.previewed ? event.detail : null);
});
fontsPage.addEventListener('font-remove', (event) => removeFont(event.detail));

const gridOption = fontsPage.querySelector('#tile-option-grid');
const rowOption = fontsPage.querySelector('#tile-option-row');
const columns = fontsPage.querySelector('#columns');

/**
 * @param {string|number} count 1 for rows, 2 to 5 for a grid, or "auto" for as many as fit
 */
function setColumns(count) {
    let isGrid = String(count) !== '1';

    gridOption.checked = isGrid;
    rowOption.checked = !isGrid;
    columns.parentElement.hidden = !isGrid;
    if ( isGrid ) {
        columns.value = count;
    }
    fontsPage.dataset.columns = count;
    fontsPage.style.setProperty('--columns', count);
}

function changeColumns(count) {
    setColumns(count);
    dp.settings.set('font-columns', count);
}

gridOption.addEventListener('change', () => changeColumns(columns.value));
rowOption.addEventListener('change', () => changeColumns(1));
columns.addEventListener('change', () => changeColumns(columns.value));
setColumns(await dp.settings.get('font-columns'));

loadButton.addEventListener('click', () => {
    loadButton.style.display = 'none';
    loadAnimation.style.display = 'inline';

    // Lets the animation appear before the work starts
    setTimeout(async () => {
        try {
            await addFonts(Object.values(await dp.font.fetch.system()), sysFonts);
        } catch (err) {
            console.error(err);
            loadButton.style.display = '';
        } finally {
            loadAnimation.style.display = 'none';
        }
    }, 100);
});

const search = fontsPage.querySelector('#font-search');
const searchName = fontsPage.querySelector('#font-name');
const searchPreview = fontsPage.querySelector('#font-name-preview');
const searchStatus = fontsPage.querySelector('#font-status');
const addButton = fontsPage.querySelector('#add-font');

searchPreview.textContent = dp.font.sampleText;

// Quotes and backslashes would break out of the CSS font name.
const getSearchName = () => searchName.value.replace(/["\\]/g, '').trim();

function updateSearch() {
    let name = getSearchName();
    let tile = tiles.get(name.toLowerCase());
    // A system font can still be added, as those are only shown after loading them
    let isListed = tile !== undefined && tile.parentElement !== sysFonts;
    let isFound = name !== '' && dp.browser.hasFont(name);

    addButton.disabled = !isFound || isListed;
    searchPreview.hidden = !isFound;
    searchPreview.style.setProperty('font-family', `"${name}"`, 'important');

    if ( isListed ) {
        searchStatus.textContent = dp.text('fonts_already_listed', name);
    } else if ( name !== '' && !isFound ) {
        searchStatus.textContent = dp.text('font_not_found', name);
    } else {
        searchStatus.textContent = '';
    }
}

searchName.addEventListener('input', updateSearch);
search.addEventListener('submit', async (event) => {
    event.preventDefault();
    updateSearch();

    if ( !addButton.disabled ) {
        let font = { name: getSearchName(), author: { name: '', link: '' } };
        let key = font.name.toLowerCase();

        try {
            await dp.font.addUser(font);
        } catch {
            searchStatus.textContent = dp.text('fonts_save_error');
            return;
        }

        tiles.get(key)?.remove();
        tiles.delete(key);
        await addFonts([font], otherFonts);
        searchName.value = '';
        updateSearch();
        searchStatus.textContent = dp.text('fonts_added', font.name);
    }
});

fontsPage.querySelector('#reset-fonts').action = () => dp.settings.reset(['current-font', 'user-fonts', 'font-columns']);

const current = await dp.font.getCurrent();

dp.font.showInPage(current);
await showPreviewName();
await addFonts(await dp.font.fetch.available(), appFonts);
// The current font may be a system font that is not on the user's list
await addFonts([...await dp.font.fetch.user(), current], otherFonts);

})();
