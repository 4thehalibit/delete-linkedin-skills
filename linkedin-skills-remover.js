/*
 * LinkedIn Skills Remover
 * Bulk-removes every skill from your own LinkedIn profile.
 *
 * How to use:
 *   1. Go to  Me > (scroll down) > Skills > Show all skills
 *      (or https://www.linkedin.com/in/me/details/skills/)
 *   2. Open the browser JavaScript console.
 *   3. If prompted, type  allow pasting  and hit enter.
 *   4. Paste the whole script and run it.
 *
 * Notes:
 *   - Deletes one skill at a time, handling the two-step confirmation dialog.
 *   - Auto-dismisses the "Try Premium" upsell that pops up during bulk edits.
 *   - Self-paced: waits for each skill to actually disappear before continuing.
 *   - Re-runnable: if LinkedIn rate-limits and it stops, just paste again to
 *     finish the remaining skills.
 */
(async function () {
    var POLL = 40;      // ms between checks
    var TIMEOUT = 6000; // give up on a single stuck step after this

    function visible(el) { return el && el.offsetParent !== null; }

    function btnByText(txt) {
        return Array.prototype.slice.call(document.querySelectorAll('button'))
            .find(function (b) { return visible(b) && b.innerText.trim() === txt; });
    }

    function countLinks() {
        return document.querySelectorAll('a[href*="/details/skills/edit/forms/"]').length;
    }

    // Dismiss any Premium / upsell dialog. Returns true if it closed one.
    function closeUpsell() {
        var dialogs = document.querySelectorAll('[role="dialog"], .artdeco-modal');
        for (var i = 0; i < dialogs.length; i++) {
            var d = dialogs[i];
            if (!visible(d)) continue;
            if (!/premium|try it free|free trial|on a roll/i.test(d.innerText)) continue;
            var x = d.querySelector('button[aria-label*="Dismiss" i], button[aria-label*="Close" i]');
            if (x) { x.click(); return true; }
            var nt = Array.prototype.slice.call(d.querySelectorAll('button'))
                .find(function (b) { return /no thanks|not now|maybe later|skip|dismiss/i.test(b.innerText); });
            if (nt) { nt.click(); return true; }
        }
        return false;
    }

    function waitFor(getter) {
        return new Promise(function (resolve, reject) {
            var start = Date.now();
            (function poll() {
                closeUpsell();                 // clear popups on every tick
                var el;
                try { el = getter(); } catch (e) {}
                if (el) return resolve(el);
                if (Date.now() - start > TIMEOUT) return reject(new Error("timeout"));
                setTimeout(poll, POLL);
            })();
        });
    }

    // Background janitor: nuke upsells even between steps
    var janitor = setInterval(closeUpsell, 100);

    var deleted = 0, stalls = 0;
    console.log("Starting skill purge...");

    try {
        while (true) {
            var before = countLinks();
            var editLink = document.querySelector('a[href*="/details/skills/edit/forms/"]');
            if (!editLink) {
                console.log("Done. Deleted " + deleted + " skill(s). None left.");
                break;
            }

            console.log("Deleting #" + (deleted + 1) + " (" + before + " left)...");
            editLink.click();

            try {
                // Step 1: edit modal -> "Delete skill"
                (await waitFor(function () { return btnByText('Delete skill'); })).click();
                // Step 2: confirmation dialog -> "Delete"
                (await waitFor(function () { return btnByText('Delete'); })).click();
                // Wait until the skill actually disappears before continuing
                await waitFor(function () { return countLinks() < before; });
                deleted++;
                stalls = 0;
                console.log("Deleted #" + deleted + ".");
            } catch (e) {
                // Interrupted (upsell, slow render, or throttling). Back off and keep going.
                closeUpsell();
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                stalls++;
                var pause = Math.min(3000, 400 * stalls);
                console.log("Stall " + stalls + " (" + e.message + ") - pausing " + pause + "ms and continuing.");
                await new Promise(function (r) { setTimeout(r, pause); });
                if (stalls >= 8) {
                    console.log("8 stalls in a row - likely rate-limited. Stopping; re-run later to finish.");
                    break;
                }
            }
        }
    } finally {
        clearInterval(janitor); // always shut off the background timer
    }

    console.log("Total deleted this run: " + deleted + ".");
})();
