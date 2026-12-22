"use strict";

(() => {

const menuOptions = document.querySelectorAll('.menu .menu-option input[type="radio"]');
const menuPages = document.querySelectorAll('.menu-page');

/**
 * Each menu option's value is the id of its page. The address keeps the open page, so a
 * reload returns to it and other pages can link to it, such as index.html#support-page.
 */
function openPage(id) {
    if ( !document.getElementById(id)?.classList.contains('menu-page') ) {
        id = menuPages[0].id;
    }

    menuPages.forEach((page) => { page.style.display = page.id === id ? 'block' : 'none'; });
    menuOptions.forEach((option) => { option.checked = option.value === id; });
}

menuOptions.forEach((option) => {
    option.addEventListener('change', () => {
        history.replaceState(null, '', `#${option.value}`);
        openPage(option.value);
        document.querySelector('.right-panel').scrollTop = 0;
    });
});

window.addEventListener('hashchange', () => openPage(location.hash.slice(1)));
openPage(location.hash.slice(1));

})();
