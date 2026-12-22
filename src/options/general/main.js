"use strict";

(async () => {

const page = await dp.options.getPage('general');

page.querySelector('#reset').addEventListener('click', async () => {
    if ( confirm(dp.text('general_reset_confirm')) ) {
        await dp.settings.reset();
        location.reload();
    }
});

})();
