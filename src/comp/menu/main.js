"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * A button with three dots that opens a small menu. Put a <button> with a value inside for each choice.
 *
 *   <dp-menu label="Options"><button value="edit">Edit</button></dp-menu>
 *
 * It sends a "menu-select" event with the chosen value as the detail.
 */
(() => {

const GAP = 5; // Pixels between the button and the menu

class Menu extends HTMLElement {
    #button = document.createElement('button');
    #list = document.createElement('div');

    connectedCallback() {
        if ( this.#button.isConnected ) {
            return;
        }

        let items = [...this.querySelectorAll('button')];

        this.#button.type = 'button';
        this.#button.className = 'menu-button';
        this.#button.setAttribute('aria-label', this.getAttribute('label'));
        this.#button.setAttribute('aria-haspopup', 'menu');
        this.#button.append(...[1, 2, 3].map(() => document.createElement('span')));

        // The browser's own popover closes on Escape or a click elsewhere, and returns the focus
        this.#list.popover = 'auto';
        this.#list.setAttribute('role', 'menu');
        this.#button.popoverTargetElement = this.#list;

        items.forEach((item) => {
            item.type = 'button';
            item.tabIndex = -1;
            item.setAttribute('role', 'menuitem');
            item.addEventListener('click', () => {
                this.#list.hidePopover();
                this.dispatchEvent(new CustomEvent('menu-select', { detail: item.value }));
            });
        });

        this.#list.append(...items);
        this.#list.addEventListener('toggle', (event) => this.#onToggle(event.newState === 'open'));
        this.#list.addEventListener('keydown', (event) => this.#onKey(event, items));
        this.replaceChildren(this.#button, this.#list);
    }

    // The menu would stay behind while the page moves
    #close = () => this.#list.hidePopover();

    #onToggle(isOpen) {
        this.#button.setAttribute('aria-expanded', isOpen);

        if ( !isOpen ) {
            window.removeEventListener('scroll', this.#close, true);
            window.removeEventListener('resize', this.#close);
            return;
        }

        let button = this.#button.getBoundingClientRect();
        let menu = this.#list.getBoundingClientRect();
        let lowest = window.innerHeight - GAP - menu.height;
        let top = button.bottom + GAP <= lowest ? button.bottom + GAP : button.top - GAP - menu.height;

        this.#list.style.left = `${Math.max(GAP, button.right - menu.width)}px`;
        this.#list.style.top = `${Math.max(GAP, Math.min(top, lowest))}px`;
        this.#list.classList.add('placed');
        this.#list.querySelector('button').focus({ preventScroll: true });
        window.addEventListener('scroll', this.#close, true);
        window.addEventListener('resize', this.#close);
    }

    #onKey(event, items) {
        let index = items.indexOf(document.activeElement);
        let next = {
            ArrowDown: (index + 1) % items.length,
            ArrowUp: (index - 1 + items.length) % items.length,
            Home: 0,
            End: items.length - 1,
        }[event.key];

        if ( next !== undefined ) {
            event.preventDefault();
            items[next].focus();
        } else if ( event.key === 'Tab' ) {
            this.#close();
        }
    }
}

dp.component.register('menu', Menu);

})();
