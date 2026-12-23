"use strict";

(async () => {

const page = await dp.options.getPage('about');

page.querySelector('.version').textContent = dp.api.runtime.getManifest().version;
page.querySelector('#privacy-help').hidden = !dp.canReport;

})();
