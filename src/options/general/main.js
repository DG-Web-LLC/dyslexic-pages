"use strict";

(async () => {

const page = await dp.options.getPage('general');

page.querySelector('#reset-general').action = () => dp.settings.reset('theme');

})();
