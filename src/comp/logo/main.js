"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * The extension's icon and name in one frame. Put it in the page's <h1>.
 *
 *   <dp-logo></dp-logo>
 */
(() => {

const TEMPLATE = new DOMParser().parseFromString(`
    <img src="/resources/img/icon.png" alt="">
    <span data-i18n="name"></span>
`, 'text/html');

class Logo extends HTMLElement {
    connectedCallback() {
        if ( this.childElementCount > 0 ) {
            return;
        }

        let content = document.importNode(TEMPLATE.body, true);

        dp.localize(content);
        this.append(...content.children);
    }
}

dp.component.register('logo', Logo);

})();
