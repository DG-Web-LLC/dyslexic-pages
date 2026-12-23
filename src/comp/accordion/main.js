"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * A section that opens and closes when its heading is clicked. Whatever is inside the tag becomes
 * the section's content.
 *
 *   <dp-accordion heading="System Fonts">...</dp-accordion>       starts closed
 *   <dp-accordion heading="System Fonts" open>...</dp-accordion>  starts open
 *
 * The heading is an <h2>. Inside a section that already has one, add level="3" for a smaller <h3>.
 * An optional `tip` attribute gives the heading a tooltip. Its `isOpen` property opens or closes it.
 */
(() => {

class Accordion extends HTMLElement {
    // The browser's own open and close element keeps keyboard, page search and screen reader support
    #details = document.createElement('details');

    connectedCallback() {
        if ( this.#details.isConnected ) {
            return;
        }

        let summary = document.createElement('summary');
        let heading = document.createElement(`h${this.getAttribute('level') ?? 2}`);
        let content = document.createElement('div');

        heading.textContent = this.getAttribute('heading');
        content.className = 'accordion-content';
        content.append(...this.childNodes);
        summary.append(heading);
        if ( this.hasAttribute('tip') ) {
            summary.dataset.tooltip = this.getAttribute('tip');
        }
        this.#details.open = this.hasAttribute('open');
        this.#details.append(summary, content);
        this.append(this.#details);
    }

    get isOpen() {
        return this.#details.open;
    }

    set isOpen(value) {
        this.#details.open = value;
    }
}

dp.component.register('accordion', Accordion);

})();
