"use strict";

(async () => {

const page = await dp.options.getPage('reading');
const controls = page.querySelector('dp-reading-controls');
const siteSelect = page.querySelector('#reading-site');
const removeButton = page.querySelector('#remove-reading-site');
const siteHelp = page.querySelector('#reading-site-help');
const status = page.querySelector('#reading-status');
const sample = page.querySelector('#reading-sample');
const address = page.querySelector('#reading-address');

let unsaved = null; // Where to save a change of the controls, and its value, until that is done
let site = null; // The website being changed, or null for the general settings

/**
 * Shows the choices on the sample text, in the same way as src/content/main.css does on a page.
 */
function showSample(reading) {
    let { RANGES, COLORS } = dp.reading;
    let colors = COLORS[reading.colors];
    let ruler = sample.querySelector('.ruler');
    let useIf = (name, value) => (reading[name] === RANGES[name].off ? '' : value);

    Object.assign(sample.style, {
        fontSize: useIf('size', `${reading.size}%`),
        letterSpacing: useIf('letters', `${reading.letters / 100}em`),
        wordSpacing: useIf('words', `${reading.words / 100}em`),
        lineHeight: useIf('lines', reading.lines / 100),
        color: reading.contrast ? colors.text : '',
        backgroundColor: reading.contrast ? colors.back : '',
    });
    ruler.hidden = !reading.ruler;
    ruler.style.height = `${reading.rulerHeight}px`;
}

async function show() {
    let sites = await dp.reading.listSites();

    if ( !sites.includes(site) ) {
        site = null;
    }
    siteSelect.replaceChildren(new Option(dp.text('reading_scope_all'), ''), ...sites.map((name) => new Option(name, name)));
    siteSelect.value = site ?? '';
    removeButton.hidden = site === null;
    siteHelp.textContent = dp.text(site ? 'reading_site_help' : 'reading_all_help');

    let reading = await dp.reading.get(site);

    if ( !unsaved ) {
        controls.value = reading;
        showSample(reading);
    }
}

async function save(place, reading) {
    try {
        await dp.reading.set(place, reading);
        status.textContent = '';
    } catch {
        status.textContent = dp.text('save_error');
    }
}

// Browsers limit how often settings are saved, and the arrow keys change a slider many times
let timer;

async function saveChange() {
    clearTimeout(timer);
    if ( unsaved ) {
        let { place, reading } = unsaved;

        unsaved = null;
        await save(place, reading);
    }
}

controls.addEventListener('reading-input', (event) => {
    unsaved = { place: site, reading: event.detail };
    showSample(event.detail);
});
controls.addEventListener('reading-change', (event) => {
    unsaved = { place: site, reading: event.detail };
    showSample(event.detail);
    clearTimeout(timer);
    timer = setTimeout(saveChange, 300);
});
window.addEventListener('pagehide', saveChange);

siteSelect.addEventListener('change', async () => {
    await saveChange();
    site = siteSelect.value || null;
    status.textContent = '';
    show();
});

removeButton.addEventListener('click', async () => {
    let name = site;

    await saveChange();
    await dp.reading.remove(name);
    await show();
    status.textContent = dp.text('pages_removed', name);
    siteSelect.focus(); // The button is hidden now
});

page.querySelector('#add-reading-site').addEventListener('submit', async (event) => {
    event.preventDefault();
    await saveChange();

    let text = dp.pages.fromText(address.value);

    if ( text === null ) {
        status.textContent = dp.text('pages_invalid');
        siteSelect.focus();
        return;
    }

    let name = text.split('/')[0];

    // One that is already listed is only opened
    if ( !(await dp.reading.listSites()).includes(name) ) {
        await save(name, await dp.reading.get());
    }
    site = name;
    address.value = '';
    await show();
    siteSelect.focus();
});

// The sidebar changes the same settings
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( dp.reading.isChange(changes, area) ) {
        show();
    }
});

page.querySelector('#reset-reading').action = async () => {
    clearTimeout(timer);
    unsaved = null;
    await dp.reading.reset();
};

await show();

})();
