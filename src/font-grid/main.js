"use strict";

if ( typeof dp === 'undefined' ) {
    throw new Error('Failed to load dependency: src/main.js');
}

(() => {

dp.fontGrid = {
    _templates: {
        grid: document.createElement('template'),
        loadButton: document.createElement('template'),
        fontTile: document.createElement('template'),
    },
    fonts: {
        add: addFont,
        remove: removeFont,
        activate: activateFont,
    },
    setLayout: setLayout,
    layouts: {
        auto: 0,
        singleColumn: 1,
        twoColumn: 2,
        threeColumn: 3,
        fourColumn: 4,
        fiveColumn: 5.
    }
};

dp.fontGrid._templates.grid.innerHTML = `
<div>

</div>
`;

dp.fontGrid._templates.fontTile.innerHTML = `
<div class="ft-header">
    <span class="ft-title"></span>
    <span class="ft-subtitle"></span>
    <span class="ft-author"></span>
    <a class="ft-datapage"></a>
</div>
<div class="ft-body">
    <span class="ft-text"></span>
</div>
<div class="ft-controls">
    
</div>
`;

dp.fontGrid._templates.loadButton.innerHTML = `
<div>
    
</div>
`;

/**
 * 
 * @param {int} layout 
 */
function setLayout(layout = dp.fontGrid.layouts.auto) {

}

function addFont() {

}

function removeFont() {

}

function activateFont() {

}

})();