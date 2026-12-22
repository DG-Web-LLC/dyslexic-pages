"use strict";

(async () => {

const page = await dp.options.getPage('reset');

page.querySelector('#reset-all').action = async () => {
    await dp.settings.reset();
    await dp.font.prune();
};

})();
