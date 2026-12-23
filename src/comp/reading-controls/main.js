"use strict";

if ( typeof dp === 'undefined' || typeof dp.component === 'undefined' || typeof dp.reading === 'undefined' ) {
    throw new Error('Failed to load dependency: src/comp/components.js and src/reading.js');
}

/**
 * The controls for text size, spacing, high-contrast mode and the reading ruler. Needs
 * <dp-accordion> and <dp-toggle>.
 *
 *   <dp-reading-controls></dp-reading-controls>
 *
 * Its `value` is an object like dp.reading.DEFAULTS. `disabled` turns everything off, and
 * `rulerOnly` everything except the ruler, which works on pages without the font too. It sends
 * "reading-input" while a slider is moved and "reading-change" when a choice is final, both with
 * the value as the detail. It saves nothing itself.
 */
(() => {

const TEMPLATE = new DOMParser().parseFromString(`
    <fieldset>
        <dp-accordion level="3" data-i18n-heading="reading_ruler" data-i18n-tip="reading_ruler_tip" open>
            <label class="switch" data-i18n-data-tooltip="reading_ruler_tip"><span data-i18n="reading_ruler_use"></span> <dp-toggle data-name="ruler"></dp-toggle></label>
            <label class="range" data-i18n-data-tooltip="reading_ruler_height_tip"><span data-i18n="reading_ruler_height"></span><output></output><input type="range" data-name="rulerHeight"></label>
        </dp-accordion>
    </fieldset>
    <fieldset class="with-font">
        <dp-accordion level="3" data-i18n-heading="reading_text" data-i18n-tip="reading_text_tip" open>
            <label class="range" data-i18n-data-tooltip="reading_size_tip"><span data-i18n="reading_size"></span><output></output><input type="range" data-name="size"></label>
            <label class="range" data-i18n-data-tooltip="reading_letters_tip"><span data-i18n="reading_letters"></span><output></output><input type="range" data-name="letters"></label>
            <label class="range" data-i18n-data-tooltip="reading_words_tip"><span data-i18n="reading_words"></span><output></output><input type="range" data-name="words"></label>
            <label class="range" data-i18n-data-tooltip="reading_lines_tip"><span data-i18n="reading_lines"></span><output></output><input type="range" data-name="lines"></label>
        </dp-accordion>
        <dp-accordion level="3" data-i18n-heading="reading_contrast" data-i18n-tip="reading_contrast_tip" open>
            <label class="switch" data-i18n-data-tooltip="reading_contrast_tip"><span data-i18n="reading_contrast_use"></span> <dp-toggle data-name="contrast"></dp-toggle></label>
            <div class="colors" role="radiogroup" data-i18n-aria-label="reading_colors" data-name="colors"></div>
        </dp-accordion>
    </fieldset>
`, 'text/html');

const COLOR_NAMES = {
    white: 'reading_colors_white',
    cream: 'reading_colors_cream',
    blue: 'reading_colors_blue',
    black: 'reading_colors_black',
    yellow: 'reading_colors_yellow',
};

let count = 0; // Gives each set of colors its own group of radio buttons

class ReadingControls extends HTMLElement {
    #value = { ...dp.reading.DEFAULTS };
    #fieldsets = [];
    #disabled = false;
    #rulerOnly = false;

    connectedCallback() {
        if ( this.#fieldsets.length > 0 ) {
            return;
        }

        let content = document.importNode(TEMPLATE.body, true);

        dp.localize(content);
        this.#fieldsets = [...content.querySelectorAll('fieldset')];
        content.querySelectorAll('input[type="range"]').forEach((input) => {
            let { min, max, step } = dp.reading.RANGES[input.dataset.name];

            Object.assign(input, { min, max, step });
        });
        this.#addColors(content.querySelector('.colors'));
        this.append(...this.#fieldsets);

        this.addEventListener('input', (event) => this.#onInput(event, 'reading-input'));
        this.addEventListener('change', (event) => this.#onInput(event, 'reading-change'));
        this.#updateDisabled();
        this.#show();
    }

    #addColors(container) {
        count++;
        for ( let [name, colors] of Object.entries(dp.reading.COLORS) ) {
            let label = document.createElement('label');
            let input = document.createElement('input');
            let text = document.createElement('span');

            input.type = 'radio';
            input.name = `reading-colors-${count}`;
            input.value = name;
            text.textContent = dp.text(COLOR_NAMES[name]);
            label.dataset.tooltip = dp.text('reading_colors_tip');
            text.style.color = colors.text;
            text.style.backgroundColor = colors.back;
            label.append(input, text);
            container.append(label);
        }
    }

    #onInput(event, type) {
        let input = event.target;
        let name = input.closest('[data-name]')?.dataset.name;

        if ( !name ) {
            return;
        }
        this.#value[name] = { range: () => Number(input.value), checkbox: () => input.checked, radio: () => input.value }[input.type]();
        if ( name === 'colors' ) {
            this.#value.contrast = true; // Choosing colors is a clear sign that they are wanted
        }
        this.#show();
        this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: this.value }));
    }

    #show() {
        this.querySelectorAll('input[type="range"]').forEach((input) => {
            let { name } = input.dataset;
            let value = this.#value[name];
            let text = getValueText(name, value);

            input.value = value;
            input.setAttribute('aria-valuetext', text);
            input.previousElementSibling.textContent = text;
        });
        this.querySelectorAll('dp-toggle').forEach((toggle) => { toggle.checked = this.#value[toggle.dataset.name]; });
        this.querySelectorAll('.colors input').forEach((input) => { input.checked = input.value === this.#value.colors; });
    }

    get value() {
        return { ...this.#value };
    }

    set value(value) {
        this.#value = { ...dp.reading.DEFAULTS, ...value };
        this.#show();
    }

    get disabled() {
        return this.#disabled;
    }

    set disabled(value) {
        this.#disabled = value;
        this.#updateDisabled();
    }

    get rulerOnly() {
        return this.#rulerOnly;
    }

    set rulerOnly(value) {
        this.#rulerOnly = value;
        this.#updateDisabled();
    }

    #updateDisabled() {
        this.#fieldsets.forEach((fieldset) => {
            fieldset.disabled = this.#disabled || (this.#rulerOnly && fieldset.className === 'with-font');
        });
    }
}

function getValueText(name, value) {
    if ( value === dp.reading.RANGES[name].off ) {
        return dp.text('reading_normal');
    }

    return name === 'rulerHeight' ? String(value) : `${value}%`;
}

dp.component.register('reading-controls', ReadingControls);

})();
