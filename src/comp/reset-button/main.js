"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * A button that asks before it resets something, then reloads the page and says it is done.
 * Set its `action` property to an async function that does the reset. It needs an id.
 *
 *   <dp-reset-button id="reset-fonts" label="Reset Fonts" question="Reset your fonts?"></dp-reset-button>
 *
 * An optional `tip` attribute gives the button a tooltip.
 */
(() => {

const DONE = 'reset-done'; // Remembers across the reload which button was used

class ResetButton extends HTMLElement {
    action = null;

    connectedCallback() {
        if ( this.childElementCount > 0 ) {
            return;
        }

        let button = document.createElement('button');
        let status = document.createElement('p');

        button.type = 'button';
        button.className = 'text-button';
        button.textContent = this.getAttribute('label');
        if ( this.hasAttribute('tip') ) {
            button.dataset.tooltip = this.getAttribute('tip');
        }
        button.addEventListener('click', () => this.#reset(status));
        status.setAttribute('role', 'status');
        this.append(button, status);

        if ( sessionStorage.getItem(DONE) === this.id ) {
            sessionStorage.removeItem(DONE);
            status.textContent = dp.text('reset_done');
        }
    }

    async #reset(status) {
        if ( !confirm(this.getAttribute('question')) ) {
            return;
        }

        try {
            await this.action();
        } catch {
            status.textContent = dp.text('reset_error');
            return;
        }

        // Every settings page shows its values once, so start them all again
        sessionStorage.setItem(DONE, this.id);
        location.reload();
    }
}

dp.component.register('reset-button', ResetButton);

})();
