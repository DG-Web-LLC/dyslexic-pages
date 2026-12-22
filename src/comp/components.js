"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

/**
 * Registers the components: custom HTML elements such as <dp-toggle>. Each has a folder here
 * with its logic and HTML in main.js and its styles in main.css.
 */
(() => {

dp.component = {
    register: registerComponent,
};

/**
 * Makes <dp-name> available to the page and loads its styles. The component stays hidden until
 * they are ready, so it never appears unstyled.
 *
 * @param {string} name also the name of the component's folder
 * @param {typeof HTMLElement} elementClass
 */
function registerComponent(name, elementClass) {
    let styles = document.createElement('link');

    styles.rel = 'stylesheet';
    styles.href = dp.api.runtime.getURL(`/src/comp/${name}/main.css`);

    let hidden = new CSSStyleSheet();
    let show = () => {
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== hidden);
    };

    hidden.replaceSync(`dp-${name} { display: none !important; }`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, hidden];
    styles.addEventListener('load', show);
    styles.addEventListener('error', show);

    document.head.append(styles);
    customElements.define(`dp-${name}`, elementClass);
}

})();
