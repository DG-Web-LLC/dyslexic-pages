"use strict";

/**
 * Reading controls for the page in the current tab. The sidebar stays open, so it follows the
 * user to other tabs and pages. The page only uses the reading settings while the font is applied
 * to it, except for the ruler.
 */
(async () => {

const applyButton = document.querySelector('#apply-font');
const status = document.querySelector('#page-status');
const fontTitle = document.querySelector('#font-title');
const fontSelect = document.querySelector('#font');
const controls = document.querySelector('dp-reading-controls');
const scope = document.querySelector('#scope');

let tab = null;
let state = null; // What the page says about itself, or null if it cannot be changed
let entry = null; // The saved page or website that decides this page's font
let site = null;  // The website with its own reading settings, or null for the general ones
let fonts = [];
let unsaved = null; // Where to save a change of the controls, and its value, until that is done
let lastShow = Promise.resolve();

document.querySelector('#options-page').addEventListener('click', () => dp.api.runtime.openOptionsPage());

/**
 * Sends a message to the page and every frame in it, or only to the page if an answer is needed.
 */
function send(message, options = {}) {
    return dp.api.tabs.sendMessage(tab.id, message, options).catch(() => null);
}

async function showPage(message = { type: 'get-page-state' }) {
    [tab] = await dp.api.tabs.query({ active: true, currentWindow: true });
    state = tab ? await send(message, { frameId: 0 }) ?? null : null;

    let isAllSites = await dp.pages.isAllSites();
    let found = state ? await dp.reading.find(state.url) : { site: null, reading: await dp.reading.get() };

    entry = state && !isAllSites ? (await dp.pages.findMatches(state.url))[0] ?? null : null;
    site = found.site;

    applyButton.disabled = state === null;
    applyButton.textContent = dp.text(state?.applied ? 'sidebar_remove' : 'sidebar_apply');
    applyButton.dataset.tooltip = dp.text(state?.applied ? 'sidebar_remove_tip' : 'sidebar_apply_tip');
    status.textContent = getStatus();
    controls.disabled = state === null;
    controls.rulerOnly = !state?.applied;
    if ( !unsaved ) {
        controls.value = found.reading;
    }

    let host = site ?? (state ? dp.pages.getSite(state.url) : '');

    document.querySelector('#scope-area').hidden = host === '';
    scope.options[1].textContent = dp.text('reading_scope_site', host);
    scope.options[1].dataset.site = host;
    scope.value = site ? 'site' : 'all';
    document.querySelector('#reset-reading').disabled = state === null;

    await showFonts(isAllSites);
}

function getStatus() {
    if ( state === null ) {
        return dp.text('popup_unavailable');
    }

    return state.isMissing ? dp.text('font_missing') : '';
}

async function showFonts(isAllSites) {
    let current = entry?.font ?? await dp.font.getCurrent();

    fonts = await dp.font.fetch.choices();
    fontSelect.replaceChildren(...fonts.map((font, index) => new Option(font.name, index)));
    fontSelect.value = fonts.findIndex((font) => font.name === current.name);
    fontTitle.textContent = dp.text(isAllSites ? 'font_for_all_sites' : 'font_default');
    if ( entry ) {
        fontTitle.textContent = dp.pages.isPage(entry.address) ? dp.text('font_for_page') : dp.text('font_for', entry.address);
    }

    let shown = fonts[fontSelect.value];

    if ( shown ) {
        dp.font.add(shown);
        dp.font.showInPage(shown);
    }
}

/**
 * Shows one state at a time, so an older one cannot finish last.
 */
function update(message) {
    lastShow = lastShow.then(() => showPage(message)).catch(console.error);

    return lastShow;
}

/**
 * Saves something, then shows the result, or why it could not be saved.
 */
async function save(action) {
    let error = '';

    try {
        await action();
    } catch {
        error = dp.text('save_error');
    }
    await update();
    status.textContent = error || status.textContent;
}

applyButton.addEventListener('click', () => update({ type: 'set-page-state', applied: !state.applied }));

fontSelect.addEventListener('change', () => save(() => {
    let font = fonts[fontSelect.value];

    return entry ? dp.pages.add(entry.address, font) : dp.font.setCurrent(font);
}));

controls.addEventListener('reading-input', (event) => {
    unsaved = { place: site, reading: event.detail };
    send({ type: 'preview-reading', reading: event.detail });
});

// Browsers limit how often settings are saved, and the arrow keys change a slider many times
let timer;

async function saveReading() {
    clearTimeout(timer);
    if ( unsaved ) {
        let { place, reading } = unsaved;

        unsaved = null;
        await dp.reading.set(place, reading);
    }
}

controls.addEventListener('reading-change', (event) => {
    unsaved = { place: site, reading: event.detail };
    clearTimeout(timer);
    timer = setTimeout(() => save(saveReading), 300);
});
window.addEventListener('pagehide', () => { saveReading().catch(() => {}); });

scope.addEventListener('change', () => save(async () => {
    await saveReading();
    if ( scope.value === 'site' ) {
        await dp.reading.set(scope.options[1].dataset.site, controls.value);
    } else {
        await dp.reading.remove(site);
    }
}));

document.querySelector('#reset-reading').addEventListener('click', () => save(async () => {
    clearTimeout(timer);
    unsaved = null;
    // A website keeps its own settings, as the general ones may not be normal
    await (site ? dp.reading.set(site, dp.reading.DEFAULTS) : dp.reading.remove());
}));

/**
 * Something changed outside the sidebar. A slider that is being moved must not jump back.
 */
function refresh() {
    if ( !unsaved ) {
        update();
    }
}

dp.api.tabs.onActivated.addListener(refresh);
dp.api.tabs.onUpdated.addListener((id, changes) => {
    if ( id === tab?.id && (changes.status === 'complete' || changes.url) ) {
        refresh();
    }
});
dp.api.runtime.onMessage.addListener((message, sender) => {
    if ( message.type === 'page-changed' && sender.tab?.id === tab?.id ) {
        refresh();
    }
});
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( dp.reading.isChange(changes, area) || dp.pages.isChange(changes, area) || (area === 'sync' && ('current-font' in changes || 'user-fonts' in changes)) ) {
        refresh();
    }
});

await update();

})();
