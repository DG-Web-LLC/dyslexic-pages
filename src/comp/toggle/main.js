"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * An on/off switch. Put it in a <label> with its text, or give it an aria-label.
 *
 *   <dp-toggle></dp-toggle>               works like a checkbox
 *   <dp-toggle name="font"></dp-toggle>   works like a radio button: one per name can be on
 *
 * It has `checked` and `disabled` properties and sends a "change" event, as an input does.
 */
(() => {

class Toggle extends HTMLElement {
    // The real input keeps keyboard, label and screen reader support
    #input = document.createElement('input');

    connectedCallback() {
        if ( this.#input.isConnected ) {
            return;
        }

        let slider = document.createElement('span');
        let label = this.getAttribute('aria-label');

        slider.className = 'slider';
        this.#input.type = this.hasAttribute('name') ? 'radio' : 'checkbox';
        this.#input.name = this.getAttribute('name') ?? '';
        if ( label ) {
            this.#input.setAttribute('aria-label', label);
            this.removeAttribute('aria-label'); // Otherwise it is read out twice
        }
        this.replaceChildren(this.#input, slider);

        // A label around the switch already does this
        slider.addEventListener('click', () => {
            if ( !this.closest('label') ) {
                this.#input.click();
            }
        });
    }

    get checked() {
        return this.#input.checked;
    }

    set checked(value) {
        this.#input.checked = value;
    }

    get disabled() {
        return this.#input.disabled;
    }

    set disabled(value) {
        this.#input.disabled = value;
    }
}

dp.component.register('toggle', Toggle);

})();
