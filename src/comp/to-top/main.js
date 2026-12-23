"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * Scrolls its page, or the scrolling element around it, back to the top. It waits as a small tab
 * at the right edge. The first click opens it into a round button and the next one scrolls up.
 * It closes again when it is not touched for a while, and is hidden when already at the top.
 *
 *   <dp-to-top></dp-to-top>
 */
(() => {

const CLOSE_DELAY = 5000;
const TEMPLATE = new DOMParser().parseFromString(`
    <button type="button" data-i18n-data-tooltip="to_top">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 12l7-7 7 7"/></svg>
    </button>
`, 'text/html');

class ToTop extends HTMLElement {
    #button = null;
    #scroller = null;
    #timer;
    // Also reports when a hidden page is shown again, as that brings back how far it was scrolled
    #observer = new ResizeObserver(() => this.#update());
    #update = () => {
        // Keeps clear of the scrollbar, which has a different width in each browser
        this.style.setProperty('--scrollbar-size', `${this.#scroller.offsetWidth - this.#scroller.clientWidth}px`);
        this.hidden = this.#scroller.scrollTop <= 0;
        if ( this.hidden ) {
            this.#setOpen(false);
        }
    };

    connectedCallback() {
        if ( !this.#button ) {
            let content = document.importNode(TEMPLATE.body, true);

            dp.localize(content);
            this.#button = content.querySelector('button');
            this.#button.addEventListener('click', () => this.#onClick());
            this.#button.addEventListener('pointermove', () => this.#waitToClose());
            this.#button.addEventListener('keydown', () => this.#waitToClose());
            this.append(this.#button);
        }

        this.#scroller = this.#findScroller();
        // Scroll events do not bubble, but can be captured
        document.addEventListener('scroll', this.#update, true);
        this.#observer.observe(this.#scroller);
        this.#setOpen(false);
        this.#update();
    }

    disconnectedCallback() {
        clearTimeout(this.#timer);
        document.removeEventListener('scroll', this.#update, true);
        this.#observer.disconnect();
    }

    #findScroller() {
        let element = this.parentElement;

        while ( element && !['auto', 'scroll'].includes(getComputedStyle(element).overflowY) ) {
            element = element.parentElement;
        }

        return element ?? document.scrollingElement;
    }

    #setOpen(isOpen) {
        this.toggleAttribute('open', isOpen);
        this.#button.setAttribute('aria-label', dp.text(isOpen ? 'to_top' : 'to_top_show'));
        this.#waitToClose();
    }

    #waitToClose() {
        clearTimeout(this.#timer);
        if ( this.hasAttribute('open') ) {
            this.#timer = setTimeout(() => this.#setOpen(false), CLOSE_DELAY);
        }
    }

    #onClick() {
        if ( !this.hasAttribute('open') ) {
            this.#setOpen(true);
            return;
        }

        let isReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.#scroller.scrollTo({ top: 0, behavior: isReduced ? 'instant' : 'smooth' });
        this.#waitToClose();
    }
}

dp.component.register('to-top', ToTop);

})();
