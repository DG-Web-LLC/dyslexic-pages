"use strict";

// The pretend web page, which the button changes to the default font and back
(async () => {

const page = await dp.options.getPage('guide/quick-start');
const demo = page.querySelector('#guide-demo');
const button = demo.querySelector('button');

button.addEventListener('click', () => {
    let isApplied = demo.classList.toggle('applied');

    button.textContent = dp.text(isApplied ? 'popup_remove' : 'popup_apply');
});

})();
