"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js');
}

/**
 * Add one <dp-tooltip></dp-tooltip> to the page. Needs src/settings.js. It shows a tooltip for any element with a data-tooltip attribute, including ones added later.
 * It appears on hover or keyboard focus, stays while the pointer is on it, and closes on Escape.
 */
(() => {

const SHOW_DELAY = 400;
const HIDE_DELAY = 150; // Time to move the pointer onto the tooltip
const GAP = 10;

let tooltip = null;
let isOn = true;
let target = null;
let hovered = null;
let described = null;
let timer;

function show(element) {
    hide();
    if ( !isOn ) {
        return;
    }
    target = element;
    tooltip.textContent = element.dataset.tooltip;
    tooltip.showPopover();

    let rect = element.getBoundingClientRect();
    let pageWidth = document.documentElement.clientWidth;
    let center = rect.left + rect.width / 2;
    let left = Math.max(GAP, Math.min(center - tooltip.offsetWidth / 2, pageWidth - tooltip.offsetWidth - GAP));
    let isAbove = rect.bottom + GAP + tooltip.offsetHeight > window.innerHeight;
    let top = isAbove ? rect.top - GAP - tooltip.offsetHeight : rect.bottom + GAP;

    tooltip.classList.toggle('above', isAbove);
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${Math.max(0, top)}px`;
    tooltip.style.setProperty('--arrow-left', `${center - left}px`);
}

function hide() {
    clearTimeout(timer);
    target = null;
    described?.removeAttribute('aria-describedby');
    described = null;

    if ( tooltip.matches(':popover-open') ) {
        tooltip.hidePopover();
    }
}

/**
 * Tooltips can be turned off in the settings.
 */
async function updateSetting() {
    isOn = await dp.settings.get('tooltips');
    if ( !isOn ) {
        hide();
    }
}

/**
 * Follows the pointer and keyboard focus anywhere on the page.
 */
function listen() {
    document.addEventListener('pointerover', (event) => {
        if ( event.pointerType === 'touch' ) {
            return;
        }

        let element = event.target.closest('[data-tooltip], dp-tooltip');

        if ( element === hovered ) {
            return;
        }
        hovered = element;
        clearTimeout(timer);

        if ( element === null ) {
            timer = setTimeout(hide, HIDE_DELAY);
        } else if ( element !== tooltip && element !== target ) {
            timer = setTimeout(show, SHOW_DELAY, element);
        }
    });

    document.documentElement.addEventListener('pointerleave', () => {
        hovered = null;
        hide();
    });

    document.addEventListener('focusin', (event) => {
        let element = event.target.closest('[data-tooltip]');

        if ( element && event.target.matches(':focus-visible') ) {
            show(element);
            described = event.target;
            described.setAttribute('aria-describedby', tooltip.id);
        }
    });

    document.addEventListener('keydown', (event) => {
        if ( event.key === 'Escape' && target ) {
            event.preventDefault(); // Closes the tooltip rather than the whole popup
            hide();
        }
    });

    // A control can change its own tooltip, such as Turn On and Turn Off
    document.addEventListener('change', () => {
        if ( target ) {
            tooltip.textContent = target.dataset.tooltip;
        }
    });

    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide);
    document.addEventListener('scroll', hide, true);
}

class Tooltip extends HTMLElement {
    connectedCallback() {
        if ( tooltip ) {
            return;
        }
        tooltip = this;
        this.id = 'tooltip';
        this.setAttribute('role', 'tooltip');
        // A popover sits above everything, so scrolling areas cannot cut it off
        this.popover = 'manual';
        listen();
        updateSetting();
        dp.api.storage.onChanged.addListener((changes, area) => {
            if ( area === 'sync' && 'tooltips' in changes ) {
                updateSetting();
            }
        });
    }
}

dp.component.register('tooltip', Tooltip);

})();
