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
 * reload returns to it and other pages can link to it, such as index.html#support. A page inside
 * another one has no menu option, so its data-parent names the one to select.
 */
function openPage(id) {
    if ( !document.getElementById(id)?.classList.contains('menu-page') ) {
        id = menuPages[0].id;
    }

    let menuId = document.getElementById(id).dataset.parent ?? id;

    menuPages.forEach((page) => { page.style.display = page.id === id ? 'block' : 'none'; });
    menuOptions.forEach((option) => { option.checked = option.value === menuId; });
    document.querySelector('.right-panel').scrollTop = 0;
}

menuOptions.forEach((option) => {
    // Not "change", as the option is already selected while a page inside it is open
    option.addEventListener('click', () => {
        history.replaceState(null, '', `#${option.value}`);
        openPage(option.value);
    });
});

window.addEventListener('hashchange', () => {
    openPage(location.hash.slice(1));

    // The link that was used is now hidden, so keyboard users continue from the new page
    let page = [...menuPages].find((page) => page.style.display === 'block');

    page.tabIndex = -1;
    page.focus({ preventScroll: true });
});
openPage(location.hash.slice(1));

})();
