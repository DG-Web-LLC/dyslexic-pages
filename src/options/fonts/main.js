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

// Names already shown. Two tiles for one font would share a selection.
const listed = new Set();

async function addFonts(fonts, container) {
    let current = await dp.font.getCurrent();

    for ( let font of fonts ) {
        if ( listed.has(font.name.toLowerCase()) ) {
            continue;
        }
        listed.add(font.name.toLowerCase());
        container.append(await dp.fontCard.create('font-tile', font, font.name === current.name));
    }
    dp.fontCard.setText(preview.value);
}

preview.addEventListener('input', () => dp.fontCard.setText(preview.value));

fontsPage.querySelector('#tile-option-grid').addEventListener('change', () => {
    fontsPage.style.setProperty('--grid-column-count', 3);
});
fontsPage.querySelector('#tile-option-row').addEventListener('change', () => {
    fontsPage.style.setProperty('--grid-column-count', 1);
});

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

// Quotes and backslashes would break out of the CSS font name.
const getSearchName = () => searchName.value.replace(/["\\]/g, '').trim();

function updateSearch() {
    let name = getSearchName();
    let isListed = listed.has(name.toLowerCase());
    let isFound = name !== '' && dp.browser.hasFont(name);

    addButton.disabled = !isFound || isListed;
    searchPreview.hidden = !isFound;
    searchPreview.style.setProperty('font-family', `"${name}"`, 'important');

    if ( isListed ) {
        searchStatus.textContent = `${name} is already on this page.`;
    } else if ( name !== '' && !isFound ) {
        searchStatus.textContent = `No font named "${name}" was found.`;
    } else {
        searchStatus.textContent = '';
    }
}

searchName.addEventListener('input', updateSearch);
search.addEventListener('submit', async (event) => {
    event.preventDefault();
    updateSearch();

    if ( !addButton.disabled ) {
        await addFonts([{ name: getSearchName(), author: { name: '', link: '' } }], otherFonts);
        searchName.value = '';
        updateSearch();
    }
});

const current = await dp.font.getCurrent();

dp.fontCard.showCurrent(current);
await addFonts(await dp.font.fetch.available(), appFonts);
// Keeps a selected system or typed font visible after the page is reopened
await addFonts([current], otherFonts);

})();
