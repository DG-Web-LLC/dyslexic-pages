"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

dp.fontCard = {
    _templates: null,
    defaultText: 'AaBbCcDdEeFfGg',
    create: createCard,
    setText: setText,
    showCurrent: showCurrent,
};

/**
 * Loads the templates in font-card.html once per page.
 */
function getTemplates() {
    dp.fontCard._templates ??= dp.file.get('/src/comp/font-card.html')
        .then((response) => response.text())
        .then((html) => new DOMParser().parseFromString(html, 'text/html'));

    return dp.fontCard._templates;
}

/**
 * @param {string} type "font-card" (popup) or "font-tile" (options page)
 * @param {object} font
 * @param {boolean} selected
 * @param {function} onSelect what choosing the font does. Makes it the default font if left out
 */
async function createCard(type, font, selected, onSelect = dp.font.setCurrent) {
    let template = (await getTemplates()).getElementById(type);
    let card = document.importNode(template.content, true).firstElementChild;
    let author = card.querySelector('.author');
    let toggle = card.querySelector('.toggle input');

    dp.localize(card);
    dp.font.add(font);

    card.querySelector('.name').textContent = font.name;
    card.querySelector('.display').textContent = dp.fontCard.defaultText;
    card.querySelector('.display').style.setProperty('font-family', `"${font.name}"`, 'important');

    author.textContent = font.author.name;
    if ( font.author.link ) {
        author.href = font.author.link;
    }

    toggle.setAttribute('aria-label', dp.text('font_enable_label', font.name));
    toggle.parentElement.dataset.tooltip = dp.text('font_use');
    toggle.checked = selected;
    toggle.addEventListener('change', async () => {
        await onSelect(font);
        showCurrent(font);
    });

    return card;
}

/**
 * Sets the sample text on every card in the page.
 */
function setText(text) {
    document.querySelectorAll('.display').forEach((element) => {
        element.textContent = text.trim() || dp.fontCard.defaultText;
    });
}

/**
 * Shows the page itself in the given font.
 */
function showCurrent(font) {
    document.documentElement.style.setProperty('--current-font', `"${font.name}"`);
}

})();
