"use strict";

/**
 * Applies the reading settings to a web page. The rules are in main.css: each one is turned on by
 * its name in the root element's data-dyslexic-pages-reading attribute.
 *
 * Two of them need to know what the website itself uses, so elements are marked first:
 * - Text size: each element with text gets its own size as a property, to multiply.
 * - High contrast: only elements that already have a background get the new one. Otherwise a clear
 *   layer over a picture would hide it.
 */
(() => {

const ATTRIBUTE = 'data-dyslexic-pages-reading';
const TEXT = 'data-dyslexic-pages-text';
const BACK = 'data-dyslexic-pages-back';
const RULER_ID = 'dyslexic-pages-ruler';
const FIELDS = 'input, textarea, select, button';

const root = document.documentElement;
const observer = new MutationObserver(onChange);
const waiting = new Set(); // Elements that were added or changed since the last scan

let used = null; // The settings in use
let isObserving = false;
let ruler = null;

dp.reading.apply = apply;

/**
 * @param {object|null} reading null removes everything
 * @param {boolean} isApplied whether the page uses the chosen font. Without it, only the ruler works
 */
function apply(reading, isApplied) {
    let { RANGES, COLORS } = dp.reading;
    let names = [];

    used = reading;
    if ( reading && isApplied ) {
        let colors = COLORS[reading.colors] ?? COLORS.cream;

        names = ['size', 'letters', 'words', 'lines'].filter((name) => reading[name] !== RANGES[name].off);
        if ( reading.contrast ) {
            names.push('contrast');
        }
        setProperties({
            scale: reading.size / 100,
            letters: `${reading.letters / 100}em`,
            words: `${reading.words / 100}em`,
            lines: reading.lines / 100,
            ...colors,
        });
    }

    if ( names.length > 0 ) {
        root.setAttribute(ATTRIBUTE, names.join(' '));
    } else {
        root.removeAttribute(ATTRIBUTE);
    }

    observe(names.includes('size') || names.includes('contrast'));
    showRuler(reading?.ruler ? reading.rulerHeight : 0);
}

function setProperties(values) {
    for ( let [name, value] of Object.entries(values) ) {
        root.style.setProperty(`--dyslexic-pages-${name}`, value);
    }
}

function observe(isOn) {
    if ( isOn ) {
        scan([root, ...root.querySelectorAll('*')]);
    }
    if ( isOn === isObserving ) {
        return;
    }
    isObserving = isOn;
    if ( isOn ) {
        observer.observe(root, { childList: true, subtree: true, attributeFilter: ['class'] });
    } else {
        observer.disconnect();
        waiting.clear();
    }
}

function onChange(records) {
    let isFirst = waiting.size === 0;

    for ( let record of records ) {
        waiting.add(record.target);
        for ( let node of record.addedNodes ) {
            if ( node instanceof Element ) {
                waiting.add(node);
                node.querySelectorAll('*').forEach((element) => waiting.add(element));
            }
        }
        // A website's own theme switch changes everything at once
        if ( record.type === 'attributes' && [root, document.body].includes(record.target) ) {
            root.querySelectorAll('*').forEach((element) => waiting.add(element));
        }
    }

    if ( isFirst && waiting.size > 0 ) {
        requestAnimationFrame(() => {
            let elements = [...waiting].filter((element) => element.isConnected);

            waiting.clear();
            if ( isObserving ) {
                scan(elements);
            }
        });
    }
}

function scan(elements) {
    elements = elements.filter((element) => element instanceof HTMLElement && element.id !== RULER_ID);

    if ( used.contrast ) {
        markBackgrounds(elements.filter((element) => !element.hasAttribute(BACK)));
    }
    if ( used.size !== dp.reading.RANGES.size.off ) {
        markText(elements.filter((element) => !element.hasAttribute(TEXT) && hasText(element)));
    }
}

function hasText(element) {
    return element.matches(FIELDS)
        || [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.data.trim() !== '');
}

/**
 * All styles are read before anything is changed, as mixing the two makes the browser start over
 * for every element.
 */
function markBackgrounds(elements) {
    let found = elements.map((element) => {
        let { backgroundColor, backgroundImage, maskImage } = getComputedStyle(element);
        // Gradients are colors too, but pictures stay
        let isGradient = backgroundImage.includes('gradient(') && !backgroundImage.includes('url(');
        let isClear = backgroundColor === 'transparent' || /^rgba\(.*, 0\)$|\/ 0\)$/.test(backgroundColor);

        if ( maskImage && maskImage !== 'none' ) {
            return isClear ? null : 'icon'; // Its color shows through the shape of an icon
        }

        return isGradient ? 'gradient' : isClear ? null : 'color';
    });

    elements.forEach((element, index) => {
        if ( found[index] ) {
            element.setAttribute(BACK, found[index]);
        }
    });
}

/**
 * Reads the website's own text sizes. The rules are off meanwhile, as new elements can inherit a size
 * that was already changed. "measure" stops the website's transitions from showing that.
 */
function markText(elements) {
    if ( elements.length === 0 ) {
        return;
    }

    let names = root.getAttribute(ATTRIBUTE) ?? '';

    root.setAttribute(ATTRIBUTE, 'measure');

    let found = elements.map((element) => {
        let { fontSize, lineHeight } = getComputedStyle(element);

        return [fontSize, lineHeight === 'normal' ? 'normal' : parseFloat(lineHeight) / parseFloat(fontSize) || 'normal'];
    });

    elements.forEach((element, index) => {
        element.style.setProperty('--dyslexic-pages-size', found[index][0]);
        element.style.setProperty('--dyslexic-pages-line', found[index][1]);
        element.setAttribute(TEXT, '');
    });

    root.setAttribute(ATTRIBUTE, `${names} measure`);
    void getComputedStyle(elements[0]).fontSize; // Makes the browser use the rules before transitions are back
    root.setAttribute(ATTRIBUTE, names);
}

function moveRuler(event) {
    ruler.style.setProperty('top', `${event.clientY}px`, 'important');
}

/**
 * The ruler is a clear bar whose shadow dims the rest of the page. Frames leave it to the page
 * they are in.
 */
function showRuler(height) {
    if ( window !== window.top ) {
        return;
    }
    if ( height === 0 ) {
        ruler?.remove();
        ruler = null;
        document.removeEventListener('pointermove', moveRuler, true);

        return;
    }

    if ( ruler === null ) {
        ruler = document.createElement('div');
        ruler.id = RULER_ID;
        ruler.setAttribute('aria-hidden', 'true');
        ruler.style.setProperty('top', '50vh', 'important');
        document.addEventListener('pointermove', moveRuler, { capture: true, passive: true });
    }
    ruler.style.setProperty('height', `${height}px`, 'important');
    if ( !ruler.isConnected ) {
        root.append(ruler);
    }
}

})();
