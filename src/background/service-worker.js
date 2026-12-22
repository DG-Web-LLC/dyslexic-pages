"use strict";

/**
 * Background entry point for Chrome and Edge. Firefox and Safari load the same files
 * from "background.scripts" in manifest.json, so keep both lists in the same order.
 */
importScripts(
    "/src/main.js",
    "/src/background/context-menu.js"
);
