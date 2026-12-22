"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * The window for the details of a font the user added, such as its name and designer. Needs
 * <dp-modal> and src/font/install.js. One per page is enough.
 *
 *   <dp-font-editor></dp-font-editor>
 *
 * Call open(font) to show it. After saving, the document gets a "font-change" event with
 * { previous, font } as the detail.
 */
(() => {

const TEMPLATE = new DOMParser().parseFromString(`
    <dp-modal id="font-editor">
        <p class="sample"></p>
        <form>
            <label for="font-editor-name" data-i18n="font_edit_name"></label>
            <div class="field"><input id="font-editor-name" type="text" maxlength="100" autocomplete="off" spellcheck="false" aria-describedby="font-editor-fixed"></div>
            <p id="font-editor-fixed" data-i18n="font_edit_fixed"></p>
            <label for="font-editor-author" data-i18n="font_edit_author"></label>
            <div class="field"><input id="font-editor-author" type="text" maxlength="100" autocomplete="off" spellcheck="false"></div>
            <label for="font-editor-link" data-i18n="font_edit_link"></label>
            <div class="field"><input id="font-editor-link" type="text" maxlength="500" autocomplete="off" spellcheck="false"></div>
            <label for="font-editor-source" data-i18n="font_edit_source"></label>
            <div class="field"><input id="font-editor-source" type="text" maxlength="500" autocomplete="off" spellcheck="false"></div>
            <p role="status"></p>
            <div class="modal-buttons">
                <button type="button" class="text-button" data-close></button>
                <button class="text-button" data-i18n="modal_save"></button>
            </div>
        </form>
    </dp-modal>
`, 'text/html');

class FontEditor extends HTMLElement {
    #modal = null;
    #font = null;
    #saved = null;

    connectedCallback() {
        if ( this.#modal ) {
            return;
        }

        let content = document.importNode(TEMPLATE.body, true);

        dp.localize(content);
        this.replaceChildren(...content.childNodes);
        this.#modal = this.querySelector('dp-modal');
        this.#get('.sample').textContent = dp.font.sampleText;
        this.#get('form').addEventListener('submit', (event) => {
            event.preventDefault();
            this.#save();
        });
    }

    #get(selector) {
        return this.querySelector(selector);
    }

    /**
     * @param {object} font
     * @param {{isNew: boolean}} options isNew if the font was just installed
     * @returns {Promise<object|null>} once closed: the changed font, or null if nothing was saved
     */
    async open(font, { isNew = false } = {}) {
        // Without files, the name is how the browser finds the font on the computer
        let hasFiles = font['font-faces']?.length > 0;

        this.#font = font;
        this.#saved = null;
        dp.font.add(font);
        this.#get('.sample').style.setProperty('font-family', `"${font.name}"`, 'important');
        this.#get('#font-editor-name').value = font.name;
        this.#get('#font-editor-name').readOnly = !hasFiles;
        this.#get('#font-editor-fixed').hidden = hasFiles;
        this.#get('#font-editor-author').value = font.author.name;
        this.#get('#font-editor-link').value = font.author.link;
        this.#get('#font-editor-source').value = font.source ?? '';
        this.#get('[role="status"]').textContent = '';
        this.#get('[data-close]').textContent = dp.text(isNew ? 'modal_skip' : 'modal_cancel');

        await this.#modal.open(dp.text(isNew ? 'font_new_title' : 'font_edit_title', font.name));

        return this.#saved;
    }

    /**
     * Reads a web address, which can be left empty or typed without https://.
     *
     * @returns {string|null} null if it is not valid
     */
    #getAddress(selector) {
        let text = this.#get(selector).value.trim();
        let address = text === '' || text.includes('://') ? text : `https://${text}`;

        return address === '' || (URL.canParse(address) && /^https?:$/.test(new URL(address).protocol)) ? address : null;
    }

    async #save() {
        let status = this.#get('[role="status"]');
        let name = dp.font.toName(this.#get('#font-editor-name').value);
        let link = this.#getAddress('#font-editor-link');
        let source = this.#getAddress('#font-editor-source');

        if ( name === '' ) {
            status.textContent = dp.text('font_edit_no_name');
            return;
        }
        if ( link === null || source === null ) {
            status.textContent = dp.text('font_edit_bad_address');
            return;
        }

        try {
            let author = { name: this.#get('#font-editor-author').value.trim(), link };

            this.#saved = await dp.font.editUser(this.#font, { name, author, source });
        } catch (err) {
            status.textContent = dp.text(err.code === 'listed' ? 'install_error_listed' : 'install_error_save', name);
            return;
        }

        document.dispatchEvent(new CustomEvent('font-change', { detail: { previous: this.#font, font: this.#saved } }));
        this.#modal.close();
    }
}

dp.component.register('font-editor', FontEditor);

})();
