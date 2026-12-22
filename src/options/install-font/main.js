"use strict";

/**
 * A page inside Fonts, opened with its Install Font button. It sends a "font-install" event to the
 * document, with the font as the detail, so the Fonts page can show it.
 */
(async () => {

const page = await dp.options.getPage('install-font');

const ERRORS = {
    'listed': 'install_error_listed',
    'bad-file': 'install_error_file',
    'too-large': 'install_error_size',
    'not-found': 'install_error_web',
    'not-saved': 'install_error_save',
};

/**
 * Runs an install and says how it went.
 *
 * @returns {Promise<boolean>} whether it worked
 */
async function install(name, status, action) {
    try {
        let font = await action();

        document.dispatchEvent(new CustomEvent('font-install', { detail: font }));
        status.textContent = dp.text('install_added', font.name);

        return true;
    } catch (err) {
        status.textContent = dp.text(ERRORS[err.code] ?? ERRORS['not-saved'], name);

        return false;
    }
}

/* From this computer */

const search = page.querySelector('#font-search');
const searchName = page.querySelector('#font-name');
const searchPreview = page.querySelector('#font-name-preview');
const searchStatus = page.querySelector('#font-name-status');
const searchButton = page.querySelector('#add-font');

searchPreview.textContent = dp.font.sampleText;

async function updateSearch() {
    let name = dp.font.toName(searchName.value);
    let listed = [...await dp.font.fetch.available(), ...await dp.font.fetch.user()];
    let isListed = listed.some((font) => font.name.toLowerCase() === name.toLowerCase());
    let isFound = name !== '' && dp.browser.hasFont(name);

    if ( name !== dp.font.toName(searchName.value) ) {
        return; // Typing went on in the meantime
    }

    searchButton.disabled = !isFound || isListed;
    searchPreview.hidden = !isFound;
    searchPreview.style.setProperty('font-family', `"${name}"`, 'important');

    if ( isListed ) {
        searchStatus.textContent = dp.text('install_error_listed', name);
    } else if ( name !== '' && !isFound ) {
        searchStatus.textContent = dp.text('font_not_found', name);
    } else {
        searchStatus.textContent = '';
    }
}

searchName.addEventListener('input', updateSearch);
search.addEventListener('submit', async (event) => {
    event.preventDefault();
    await updateSearch();

    if ( searchButton.disabled ) {
        return;
    }

    let font = { name: dp.font.toName(searchName.value), author: { name: '', link: '' } };
    let isAdded = await install(font.name, searchStatus, async () => {
        await dp.font.addUser(font);

        return font;
    });

    if ( isAdded ) {
        searchName.value = '';
        searchPreview.hidden = true;
        searchButton.disabled = true;
    }
});

/* From a file */

const fileInput = page.querySelector('#font-file');
const fileForm = page.querySelector('#font-file-form');
const fileName = page.querySelector('#font-file-name');
const filePreview = page.querySelector('#font-file-preview');
const fileStatus = page.querySelector('#font-file-status');
let file = null;
let fileFace = null; // Shows the sample text before the font is installed

filePreview.textContent = dp.font.sampleText;
filePreview.style.setProperty('font-family', '"Dyslexic Pages Preview"', 'important');

function closeFile() {
    if ( fileFace ) {
        document.fonts.delete(fileFace);
    }
    file = null;
    fileFace = null;
    fileForm.hidden = true;
    fileInput.value = ''; // Lets the same file be chosen again
}

page.querySelector('#choose-font-file').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
    let [chosen] = fileInput.files;

    if ( !chosen ) {
        return;
    }
    closeFile();
    fileStatus.textContent = '';

    try {
        let face = await new FontFace('Dyslexic Pages Preview', await chosen.arrayBuffer()).load();

        document.fonts.add(face);
        fileFace = face;
    } catch {
        fileStatus.textContent = dp.text('install_error_file', chosen.name);
        return;
    }

    file = chosen;
    // Turns "Lexend-Regular.ttf" into "Lexend", as a suggestion
    fileName.value = dp.font.toName(chosen.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').replace(/ regular$/i, ''));
    fileForm.hidden = false;
    fileName.focus();
});
fileForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    let name = dp.font.toName(fileName.value);

    if ( name === '' || file === null ) {
        fileName.focus();
        return;
    }
    if ( await install(name, fileStatus, () => dp.font.installFile(file, name)) ) {
        closeFile();
        page.querySelector('#choose-font-file').focus();
    }
});

/* From the web */

const webForm = page.querySelector('#font-web-form');
const webName = page.querySelector('#font-web-name');
const webNames = page.querySelector('#font-web-names');
const webStatus = page.querySelector('#font-web-status');
const webButton = webForm.querySelector('button');
const server = page.querySelector('#font-server');

for ( let [id, { name }] of Object.entries(dp.font.servers) ) {
    server.add(new Option(name, id));
}

function showServer() {
    page.querySelector('#font-server-site').href = dp.font.servers[server.value].site;
}

server.addEventListener('change', showServer);
showServer();

webName.addEventListener('focus', async () => {
    webNames.append(...(await dp.font.fetch.serverNames()).map((name) => new Option('', name)));
}, { once: true });
webForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    let name = dp.font.toName(webName.value);

    if ( name === '' || webButton.disabled ) {
        webName.focus();
        return;
    }

    webButton.disabled = true;
    webStatus.textContent = dp.text('install_web_loading');
    if ( await install(name, webStatus, () => dp.font.installFromServer(server.value, name)) ) {
        webName.value = '';
    }
    webButton.disabled = false;
});

})();
