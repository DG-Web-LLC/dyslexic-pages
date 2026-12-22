"use strict";

(async () => {

const page = await dp.options.getPage('support');

page.querySelector('.version').textContent = dp.api.runtime.getManifest().version;
page.querySelector('#browser-details').textContent = navigator.userAgent;

})();
