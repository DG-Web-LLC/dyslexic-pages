"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

const style = `
/**
 * This style sheet is designed to work with HTML elements defined in the following
 * 
 * <label class="switch">
 *      <input type="checkbox" />
 *      <span class="slider"></span>
 * </label>
 * ---
 * <label class="switch">
 *      <input type="checkbox" />
 *      <span class="slider round"></span>
 * </label>
 */

/* The switch - the box around the slider */
.switch {
    position: relative;
    display: inline-block;
    width: 3.75em;
    height: 2.125em;
}

/* Hide default HTML checkbox */
.switch > input {
    opacity: 0;
    width: 0;
    height: 0;
}

/* The slider */
.switch > .slider {
    position: absolute;
    cursor: pointer;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: var(--slider-background-color);
    -webkit-transition: .4s;
    transition: .4s;
}

/* The slider slide */
.switch > .slider:before {
    position: absolute;
    content: "";
    height: 1.625em;
    width: 1.625em;
    left: 0.25em;
    bottom: 0.25em;
    background-color: var(--slider-color);
    -webkit-transition: .4s;
    transition: .4s;
}

.switch > input:checked + .slider {
    background-color: var(--slider-background-color2);
}

.switch > input:focus + .slider {
    box-shadow: 0 0 1px var(--slider-background-color2);
}

/* Slider Animation */ 
.switch > input:checked + .slider:before {
    -webkit-transform: translateX(1.625em);
    -ms-transform: translateX(1.625em);
    transform: translateX(1.625em);
}

/* Rounded slider box */
.switch > .slider.round {
    border-radius: 35% / 50%;
}

/* Rounded slider slide */
.switch > .slider.round:before {
    border-radius: 50%;
}
`;

const html = `
<label class="switch">
    <input type="checkbox" />
    <span class="slider"></span>
</label>
`;

class dpSwitch extends HTMLElement {
    static observedAttributes = [
        'round'
    ]
}

customElements.define("dp-switch", dpSwitch);