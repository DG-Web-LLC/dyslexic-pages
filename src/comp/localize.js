"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

/**
 * Fills in text from _locales/<language>/messages.json. In HTML, use:
 *
 *   data-i18n="key"             sets the element's text
 *   data-i18n-<attribute>="key" sets an attribute, such as data-i18n-placeholder
 *
 * If the element has other elements inside, the message marks where they go with numbered tags:
 * "See the <1>Fonts</1> page" puts "Fonts" in the first one. A translation can move the tags.
 * With nothing between the tags, that element's own content is kept.
 */
(() => {

const PREFIX = 'data-i18n-';

dp.text = getText;
dp.localize = localize;

/**
 * @param {string} name the message's key in messages.json
 * @param {...string} values fill in the message's placeholders, in order
 */
function getText(name, ...values) {
    return dp.browser.local.getMessage(name, values.map(String));
}

function setText(element, text) {
    let children = [...element.children];
    // Gives [text, number, inner text, text, number, inner text, ..., text]
    let parts = text.split(/<(\d+)>(.*?)<\/\1>/);
    let nodes = [parts[0]];

    for ( let i = 1; i < parts.length; i += 3 ) {
        let child = children[parts[i] - 1];

        if ( child && parts[i + 1] ) {
            child.textContent = parts[i + 1];
        }
        nodes.push(child ?? parts[i + 1], parts[i + 2]);
    }

    element.replaceChildren(...nodes);
}

/**
 * Fills in the text of everything inside a document or element.
 */
function localize(root) {
    root.querySelectorAll('*').forEach((element) => {
        for ( let { name, value } of [...element.attributes] ) {
            if ( name === 'data-i18n' ) {
                setText(element, getText(value));
            } else if ( name.startsWith(PREFIX) ) {
                element.setAttribute(name.slice(PREFIX.length), getText(value));
            }
        }
    });
}

// Tells screen readers which language the text is in
document.documentElement.lang = getText('language');
localize(document);

})();
