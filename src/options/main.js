"use strict";

(() => {

const menuPages = [...document.querySelectorAll('.menu-page')];
const groups = new Map(); // The menu options that have other pages inside them, by id

menuPages.filter((page) => page.dataset.parent).forEach(addSubOption);

const menuOptions = document.querySelectorAll('.menu .menu-option input[type="radio"]');
let openId = null;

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
 * Lists a page below the menu option named in its data-parent. Its data-title is the text to show.
 */
function addSubOption(page) {
    let parentId = page.dataset.parent;

    if ( !groups.has(parentId) ) {
        groups.set(parentId, createGroup(parentId));
    }

    let option = document.createElement('label');
    let input = document.createElement('input');
    let box = document.createElement('span');
    let text = document.createElement('p');

    option.className = 'menu-option';
    input.type = 'radio';
    input.name = 'menu-group';
    input.value = page.id;
    text.textContent = page.dataset.title;
    box.append(text);
    option.append(input, box);
    groups.get(parentId).list.append(option);
}

/**
 * Gives a menu option a list for its pages, and a button beside it that only opens or closes it.
 */
function createGroup(id) {
    let option = document.querySelector(`.menu-option input[value="${id}"]`).closest('.menu-option');
    let row = document.createElement('div');
    let button = document.createElement('button');
    let list = document.createElement('div');

    row.className = 'menu-row';
    button.type = 'button';
    button.className = 'menu-toggle';
    button.setAttribute('aria-label', dp.text('menu_group', option.textContent.trim()));
    button.setAttribute('aria-controls', `menu-${id}`);
    button.addEventListener('click', () => {
        setOpen(id, list.hidden);
        showSelected();
    });
    list.className = 'sub-options';
    list.id = `menu-${id}`;
    option.replaceWith(row, list);
    row.append(option, button);

    return { button, list };
}

function setOpen(id, isOpen) {
    let { button, list } = groups.get(id);

    list.hidden = !isOpen;
    button.setAttribute('aria-expanded', isOpen);
    button.dataset.tooltip = dp.text(isOpen ? 'menu_group_close' : 'menu_group_open');
}

/**
 * Selects the open page in the menu, or the option it is inside of while that one is closed.
 */
function showSelected() {
    let parentId = document.getElementById(openId).dataset.parent;
    let menuId = parentId && groups.get(parentId).list.hidden ? parentId : openId;

    menuOptions.forEach((option) => { option.checked = option.value === menuId; });
}

/**
 * Each menu option's value is the id of its page. The address keeps the open page, so a
 * reload returns to it and other pages can link to it, such as index.html#support. Only the
 * pages that belong with the open one are listed below their menu option.
 */
function openPage(id) {
    if ( !document.getElementById(id)?.classList.contains('menu-page') ) {
        id = menuPages[0].id;
    }

    openId = id;
    menuPages.forEach((page) => { page.style.display = page.id === id ? 'block' : 'none'; });
    groups.forEach((_, parentId) => setOpen(parentId, parentId === (document.getElementById(id).dataset.parent ?? id)));
    showSelected();
    document.querySelector('.right-panel').scrollTop = 0;
}

menuOptions.forEach((option) => {
    // Not "change", as the option is already selected while it is closed with one of its pages open
    option.addEventListener('click', () => {
        history.replaceState(null, '', `#${option.value}`);
        openPage(option.value);
    });
});

window.addEventListener('hashchange', () => {
    openPage(location.hash.slice(1));

    // The link that was used is now hidden, so keyboard users continue from the new page
    let page = menuPages.find((page) => page.style.display === 'block');

    page.tabIndex = -1;
    page.focus({ preventScroll: true });
});
openPage(location.hash.slice(1));

})();
