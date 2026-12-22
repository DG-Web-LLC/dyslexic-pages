"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * Shows a font with what it normally comes with, sample text and a switch to choose it. Needs <dp-toggle>
 * and src/font/loader.js.
 *
 *   <dp-font-card></dp-font-card>           the full card
 *   <dp-font-card compact></dp-font-card>   the smaller one in the popup, without links or buttons
 *   <dp-font-card removable></dp-font-card> adds a Remove button
 *   <dp-font-card previewable></dp-font-card> can be clicked to preview the font, and is then highlighted
 *
 * Set its `font` property before adding it to the page. It also has `checked`, `previewed`
 * and `text` properties. It sends "font-select", "font-preview" and "font-remove" events, with the
 * font as the detail.
 */
(() => {

const TEMPLATE = new DOMParser().parseFromString(`
    <p><span class="name"></span> <a class="author" target="_blank"></a></p>
    <p class="origins" hidden></p>
    <p class="display"></p>
    <div>
        <span data-i18n="font_enable"></span>&nbsp;&nbsp;
        <dp-toggle name="font-toggle" data-i18n-data-tooltip="font_use"></dp-toggle>
        <a class="source" target="_blank" data-i18n="font_source" hidden></a>
        <button class="remove text-button" data-i18n="font_remove" hidden></button>
    </div>
`, 'text/html');

class FontCard extends HTMLElement {
    #toggle = null;
    #checked = false;
    #previewed = false;
    #text = '';

    font = null;

    connectedCallback() {
        if ( this.#toggle ) {
            return;
        }

        let content = document.importNode(TEMPLATE.body, true);
        let author = content.querySelector('.author');
        let source = content.querySelector('.source');
        let remove = content.querySelector('.remove');

        this.#toggle = content.querySelector('dp-toggle');
        dp.localize(content);
        dp.font.add(this.font);

        if ( this.hasAttribute('previewable') ) {
            this.#addPreviewButton(content);
        }

        content.querySelector('.name').textContent = this.font.name;
        content.querySelector('.display').style.setProperty('font-family', `"${this.font.name}"`, 'important');
        this.#toggle.setAttribute('aria-label', dp.text('font_enable_label', this.font.name));
        this.#toggle.addEventListener('change', () => this.#send('font-select'));

        author.textContent = this.font.author.name;
        if ( this.font.author.link ) {
            author.href = this.font.author.link;
        }
        if ( this.font.source && !this.hasAttribute('compact') ) {
            source.href = this.font.source;
            source.hidden = false;
            source.setAttribute('aria-label', dp.text('font_source_label', this.font.name));
        }
        if ( this.hasAttribute('removable') ) {
            remove.hidden = false;
            remove.setAttribute('aria-label', dp.text('font_remove_label', this.font.name));
            remove.addEventListener('click', () => this.#send('font-remove'));
        }

        this.replaceChildren(...content.childNodes);
        this.#showOrigins();
        this.checked = this.#checked;
        this.previewed = this.#previewed;
        this.text = this.#text;
    }

    /**
     * Lets a click anywhere on the card turn the preview on or off. The sample text becomes a
     * button, so this also works with a keyboard and a screen reader.
     */
    #addPreviewButton(content) {
        let button = document.createElement('button');

        button.type = 'button';
        button.className = 'display';
        button.dataset.tooltip = dp.text('font_preview');
        button.setAttribute('aria-label', dp.text('font_preview_label', this.font.name));
        content.querySelector('.display').replaceWith(button);

        this.addEventListener('click', (event) => {
            let isOtherControl = event.target.closest('a, dp-toggle, button:not(.display)');
            let selection = getSelection();
            let isSelectingText = !selection.isCollapsed && this.contains(selection.anchorNode);

            if ( isOtherControl || isSelectingText ) {
                return;
            }
            this.previewed = !this.previewed;
            this.#send('font-preview');
        });
    }

    /**
     * Shows what the font normally comes with, if that is known.
     */
    async #showOrigins() {
        let names = (await dp.font.fetch.origins(this.font.name)).map(({ product, optional }) =>
            optional ? dp.text('font_origin_optional', product) : product);

        if ( this.font['font-faces']?.some((face) => face.src) ) {
            names.unshift(dp.text('name')); // The extension includes the font's files
        }
        if ( names.length > 0 ) {
            let list = new Intl.ListFormat(document.documentElement.lang, { type: 'conjunction' }).format(names);
            let origins = this.querySelector('.origins');

            origins.textContent = dp.text('font_origins', list);
            origins.hidden = false;
        }
    }

    #send(name) {
        this.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: this.font }));
    }

    get checked() {
        return this.#toggle?.checked ?? this.#checked;
    }

    set checked(value) {
        this.#checked = value;
        if ( this.#toggle ) {
            this.#toggle.checked = value;
        }
    }

    /**
     * Whether the card is highlighted as the font being previewed. Needs the `previewable` attribute.
     */
    get previewed() {
        return this.#previewed;
    }

    set previewed(value) {
        this.#previewed = value;
        this.classList.toggle('previewed', value);
        this.querySelector('button.display')?.setAttribute('aria-pressed', value);
    }

    /**
     * The sample text. The default text is shown if it is empty.
     */
    get text() {
        return this.#text;
    }

    set text(value) {
        this.#text = value.trim();
        if ( this.#toggle ) {
            this.querySelector('.display').textContent = this.#text || dp.font.sampleText;
        }
    }
}

dp.component.register('font-card', FontCard);

})();
