"use strict";

(async () => {

const page = await dp.options.getPage('general');

// The id of each switch is the name of its setting
const switches = page.querySelectorAll('dp-toggle');

let saving = 0; // How many clicks are still being saved

async function showSwitches() {
    for ( let element of switches ) {
        let isOn = await dp.settings.get(element.id);

        // Otherwise an older value could undo a click made just now
        if ( saving === 0 ) {
            element.checked = isOn;
        }
    }
}

switches.forEach((element) => {
    element.addEventListener('change', async () => {
        saving++;
        try {
            await dp.settings.set(element.id, element.checked);
        } finally {
            saving--;
            await showSwitches();
        }
    });
});

// Settings can also change in another tab, or on another device
dp.api.storage.onChanged.addListener((changes, area) => {
    if ( area === 'sync' ) {
        showSwitches();
    }
});

const LOADED = 'backup-loaded'; // Remembers across the reload that a file was used
const backupFile = page.querySelector('#backup-file');
const backupStatus = page.querySelector('#backup-status');

page.querySelector('#save-backup').addEventListener('click', async () => {
    let link = document.createElement('a');

    link.href = URL.createObjectURL(new Blob([await dp.backup.create()], { type: 'application/json' }));
    link.download = 'dyslexic-pages-settings.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000); // Leaves time to choose a folder
});

page.querySelector('#load-backup').addEventListener('click', () => backupFile.click());

backupFile.addEventListener('change', async () => {
    let [file] = backupFile.files;

    if ( !file ) {
        return;
    }
    if ( confirm(dp.text('general_backup_confirm')) ) {
        try {
            await dp.backup.restore(await file.text());
            await dp.font.prune();
            sessionStorage.setItem(LOADED, 'true');
            location.reload();
        } catch {
            backupStatus.textContent = dp.text('general_backup_error');
        }
    }
    backupFile.value = ''; // Lets the same file be chosen again
});

if ( sessionStorage.getItem(LOADED) ) {
    sessionStorage.removeItem(LOADED);
    backupStatus.textContent = dp.text('general_backup_done');
}

page.querySelector('#reset-general').action = () => dp.settings.reset(['theme', 'context-menu', 'tooltips']);

await showSwitches();

})();
