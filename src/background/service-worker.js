"use strict";

/**
 * Background entry point for Chrome and Edge. Firefox and Safari load the same files
 * from "background.scripts" in manifest.json, so keep both lists in the same order.
 */
importScripts(
    "/src/main.js",
    "/src/settings.js",
    "/src/pages.js",
    "/src/reading.js",
    "/src/font/loader.js",
    "/src/background/context-menu.js",
    "/src/background/page-font.js",
    "/src/background/frames.js"
);
