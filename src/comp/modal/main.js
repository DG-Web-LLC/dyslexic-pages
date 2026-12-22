"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * A window over the page, which has to be closed before going on. Whatever is inside the tag
 * becomes its content. A button inside with a `data-close` attribute closes it, and so does Escape.
 *
 *   <dp-modal>...<button data-close>Cancel</button></dp-modal>
 *
 * Call open(heading) to show it, which resolves once it is closed, and close() to hide it.
 */
(() => {

class Modal extends HTMLElement {
    // The browser's own dialog keeps the focus inside, and returns it afterwards
    #dialog = document.createElement('dialog');
    #heading = document.createElement('h2');
    #onClose = () => {};

    connectedCallback() {
        if ( this.#dialog.isConnected ) {
            return;
        }

        this.#heading.id = `${this.id}-heading`;
        this.#dialog.setAttribute('aria-labelledby', this.#heading.id);
        this.#dialog.append(this.#heading, ...this.childNodes);
        this.#dialog.addEventListener('click', (event) => {
            if ( event.target.closest('[data-close]') ) {
                this.close();
            }
        });
        // Escape closes it without calling close()
        this.#dialog.addEventListener('close', () => this.#onClose());
        this.append(this.#dialog);
    }

    open(heading) {
        this.#heading.textContent = heading;
        this.#dialog.showModal();

        return new Promise((resolve) => { this.#onClose = resolve; });
    }

    close() {
        this.#dialog.close();
        this.#onClose();
    }
}

dp.component.register('modal', Modal);

})();
