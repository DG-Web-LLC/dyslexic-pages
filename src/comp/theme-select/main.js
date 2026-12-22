"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * Lets the user choose the theme of the extension's own pages. It shows the saved theme, saves
 * a new choice and follows changes made elsewhere. src/comp/theme.js applies the theme.
 * Needs src/settings.js. Give it an aria-label or aria-labelledby.
 *
 *   <dp-theme-select aria-labelledby="theme-title"></dp-theme-select>
 */
(() => {

const TEMPLATE = new DOMParser().parseFromString(`
    <label><input type="radio" name="theme" value="system"> <span data-i18n="theme_system"></span></label>
    <label><input type="radio" name="theme" value="light"> <span data-i18n="theme_light"></span></label>
    <label><input type="radio" name="theme" value="dark"> <span data-i18n="theme_dark"></span></label>
`, 'text/html');

class ThemeSelect extends HTMLElement {
    #onStorageChange = (changes, area) => {
        if ( area === 'sync' && 'theme' in changes ) {
            this.#showSaved();
        }
    };

    connectedCallback() {
        if ( this.childElementCount === 0 ) {
            let content = document.importNode(TEMPLATE.body, true);

            dp.localize(content);
            this.setAttribute('role', 'radiogroup');
            this.append(...content.childNodes);
            this.addEventListener('change', (event) => dp.settings.set('theme', event.target.value));
        }

        dp.api.storage.onChanged.addListener(this.#onStorageChange);
        this.#showSaved();
    }

    disconnectedCallback() {
        dp.api.storage.onChanged.removeListener(this.#onStorageChange);
    }

    async #showSaved() {
        let theme = await dp.settings.get('theme');

        this.querySelectorAll('input').forEach((option) => { option.checked = option.value === theme; });
    }
}

dp.component.register('theme-select', ThemeSelect);

})();
