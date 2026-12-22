"use strict";

(() => {

const menuOptions = document.querySelectorAll('.menu .menu-option input[type="radio"]');
const menuPages = document.querySelectorAll('.menu-page');

// Menu options and pages are matched by position.
menuOptions.forEach((option, index) => {
    option.addEventListener('change', () => {
        menuPages.forEach((page, pageIndex) => {
            page.style.display = pageIndex === index ? 'block' : 'none';
        });
    });
});

menuOptions[0].checked = true;
menuOptions[0].dispatchEvent(new Event('change'));

})();
