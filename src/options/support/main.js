"use strict";

/**
 * The report form cannot be sent yet, so dp.canReport in src/main.js hides it. Once the website has
 * a matching form, the button can open it with these details already filled in. Before turning it on:
 *
 * - Put the details after a # in the address and not after a ?, so they are not kept in server logs.
 * - Declare the page's address and the browser details under "data_collection_permissions" in
 *   manifest.json, and ask for them on the click. Update the privacy text on the About page too.
 */
(async () => {

const page = await dp.options.getPage('support');
const form = page.querySelector('#report');

if ( !dp.canReport ) {
    return;
}

form.hidden = false;
page.querySelector('#contact').hidden = true;
page.querySelector('#contact-form').hidden = false;

form.querySelector('#report-version').value = dp.api.runtime.getManifest().version;
form.querySelector('#report-browser').value = navigator.userAgent;
form.addEventListener('submit', (event) => event.preventDefault());

// The popup's Help button leaves the page it was opened on. It is only used once.
const { report } = await dp.api.storage.session.get('report');

if ( report ) {
    form.querySelector('#report-address').value = report.address;
    form.querySelector('#report-font').value = report.font;
    await dp.api.storage.session.remove('report');
}

})();
