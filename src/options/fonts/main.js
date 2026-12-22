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
let systemFonts = []; // Every system font, once they are loaded
let previewed = null; // The key in `tiles` of the font shown in the preview box, if one is chosen

/**
 * Fonts that come with the extension are marked and cannot be removed. Only the ones the user
 * added have a Remove button.
 */
async function addFonts(fonts, container, { isRemovable = false, isBuiltIn = false } = {}) {
    let current = await dp.font.getCurrent();

    for ( let font of fonts ) {
        let key = font.name.toLowerCase();

        if ( tiles.has(key) ) {
            continue;
        }

        let tile = document.createElement('dp-font-card');

        tile.toggleAttribute('removable', isRemovable);
        tile.toggleAttribute('built-in', isBuiltIn);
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
 * Puts a removed font back in its place among the system fonts, if it is one of them.
 */
async function returnToSystem(font) {
    let index = systemFonts.findIndex((other) => other.name.toLowerCase() === font.name.toLowerCase());

    if ( index === -1 ) {
        return;
    }
    await addFonts([systemFonts[index]], sysFonts);

    let next = systemFonts.slice(index + 1)
        .map((other) => tiles.get(other.name.toLowerCase()))
        .find((tile) => tile?.parentElement === sysFonts);

    sysFonts.insertBefore(tiles.get(font.name.toLowerCase()), next ?? null);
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

    await returnToSystem(font);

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

    // A system font the user chooses is kept with the installed ones
    if ( event.target.parentElement === sysFonts ) {
        try {
            await dp.font.addUser(event.detail);
            await showInstalled(event.detail);
            status.textContent = dp.text('fonts_moved', event.detail.name);
        } catch {
            status.textContent = dp.text('install_error_save', event.detail.name);
        }
    }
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
            systemFonts = Object.values(await dp.font.fetch.system());
            await addFonts(systemFonts, sysFonts);
        } catch (err) {
            console.error(err);
            loadButton.style.display = '';
        } finally {
            loadAnimation.style.display = 'none';
        }
    }, 100);
});

/**
 * Shows a font the user added. A system font moves from its own section to the installed ones.
 */
async function showInstalled(font) {
    let key = font.name.toLowerCase();
    let isFocused = tiles.get(key)?.contains(document.activeElement);

    tiles.get(key)?.remove();
    tiles.delete(key);
    await addFonts([font], installedFonts, { isRemovable: true });

    if ( isFocused ) {
        tiles.get(key).querySelector('input').focus({ preventScroll: true });
    }
}

/**
 * Shows a font's new details on the card it already has.
 */
async function showChanged(previous, font) {
    let oldKey = previous.name.toLowerCase();
    let oldTile = tiles.get(oldKey);
    let isPreviewed = previewed === oldKey;

    tiles.delete(oldKey);
    if ( font.name !== previous.name ) {
        dp.font.unload(previous);
    }
    await addFonts([font], installedFonts, { isRemovable: true });
    oldTile.replaceWith(tiles.get(font.name.toLowerCase()));

    if ( isPreviewed ) {
        setPreviewFont(font);
    }
    dp.font.showInPage(await dp.font.getCurrent());
    await showPreviewName();
    tiles.get(font.name.toLowerCase()).querySelector('.menu-button').focus({ preventScroll: true });
}

// Sent by <dp-font-editor>
document.addEventListener('font-change', (event) => showChanged(event.detail.previous, event.detail.font));

// Sent by the Install Font and Pages pages
document.addEventListener('font-install', (event) => showInstalled(event.detail));

fontsPage.querySelector('#reset-fonts').action = async () => {
    await dp.settings.reset(['current-font', 'user-fonts', 'font-columns']);
    await dp.font.prune();
};

const current = await dp.font.getCurrent();

dp.font.showInPage(current);
await showPreviewName();
await addFonts(await dp.font.fetch.available(), installedFonts, { isBuiltIn: true });
// The current font may be a system font chosen before those were kept on the user's list
if ( await dp.font.canInstall(current.name) ) {
    await dp.font.addUser(current).catch(console.error);
}
await addFonts([...await dp.font.fetch.user(), current], installedFonts, { isRemovable: true });
await dp.font.prune(); // Browser sync can remove a font on this device without its files

})();
