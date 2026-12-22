"use strict";

(async () => {

const page = await dp.options.getPage('reset');

page.querySelector('#reset-all').action = () => dp.settings.reset();

})();
