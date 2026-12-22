"use strict";

(async () => {

const page = await dp.options.getPage('fonts');
const fontsPage = page.querySelector('#fonts-page');
const installedFonts = fontsPage.querySelector('#installed-fonts');
const sysFonts = fontsPage.querySelector('#sys-fonts');
const loadButton = fontsPage.querySelector('#load-sys-fonts');
const loadAnimation = fontsPage.querySelector('#loading-sys-fonts-icon');
const status = fontsPage.querySelector('#font-status');
const preview = fontsPage.querySelector('#font-preview');
const previewTitle = fontsPage.querySelector('#font-preview-title');

// The tile of every font shown, by name in lower case. Two tiles for one font would share a selection.
const tiles = new Map();
let previewed = null; // The key in `tiles` of the font shown in the preview box, if one is chosen

async function addFonts(fonts, container, isRemovable = false) {
    let current = await dp.font.getCurrent();

    for ( let font of fonts ) {
        let key = font.name.toLowerCase();

        if ( tiles.has(key) ) {
            continue;
        }

        let tile = document.createElement('dp-font-card');

        tile.toggleAttribute('removable', isRemovable);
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
    await dp.font.prune();
    dp.font.unload(font);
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
    status.textContent = dp.text('fonts_removed', font.name);
    fontsPage.querySelector('.install a').focus(); // The button is gone, so keyboard users continue from here
}

preview.placeholder = dp.font.sampleText; // The cards also show this until something is typed
preview.addEventListener('input', () => {
    tiles.forEach((tile) => { tile.text = preview.value; });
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

// Sent by the Install Font page. A system font of the same name moves to the installed ones
document.addEventListener('font-install', async (event) => {
    let key = event.detail.name.toLowerCase();

    tiles.get(key)?.remove();
    tiles.delete(key);
    await addFonts([event.detail], installedFonts, true);
});

fontsPage.querySelector('#reset-fonts').action = async () => {
    await dp.settings.reset(['current-font', 'user-fonts', 'font-columns']);
    await dp.font.prune();
};

const current = await dp.font.getCurrent();

dp.font.showInPage(current);
await showPreviewName();
await addFonts(await dp.font.fetch.available(), installedFonts);
// The current font may be a system font that is not on the user's list
await addFonts([...await dp.font.fetch.user(), current], installedFonts, true);
await dp.font.prune(); // Browser sync can remove a font on this device without its files

})();
