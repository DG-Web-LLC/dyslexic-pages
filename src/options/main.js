"use strict";

(() => {

const menuOptions = document.querySelectorAll('.menu .menu-option input[type="radio"]');
const menuPages = document.querySelectorAll('.menu-page');

dp.options = {
    _pages: {},
    getPage: getPage,
};

/**
 * Fills a menu page with the HTML from its folder, once, and returns its element. Each page's
 * own scripts wait for this before they use it.
 *
 * @param {string} id the page's id, which is also the name of its folder
 */
function getPage(id) {
    dp.options._pages[id] ??= dp.file.get(`/src/options/${id}/main.html`)
        .then((response) => response.text())
        .then((html) => {
            let page = document.getElementById(id);
            let content = new DOMParser().parseFromString(html, 'text/html');

            dp.localize(content);
            page.append(...content.body.childNodes);

            return page;
        });

    return dp.options._pages[id];
}

/**
 * Each menu option's value is the id of its page. The address keeps the open page, so a
 * reload returns to it and other pages can link to it, such as index.html#support.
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
