/*
 * LinkedIn Skills Adder
 * Bulk-adds skills to your own LinkedIn profile from a list.
 *
 * How to use:
 *   1. Go to  Me > (scroll down) > Skills > Show all skills
 *      (or https://www.linkedin.com/in/me/details/skills/)
 *   2. Open the browser JavaScript console.
 *   3. If prompted, type  allow pasting  and hit enter.
 *   4. Edit the `skills` array below with the skills you want.
 *   5. Paste the whole script and run it.
 *
 * Notes:
 *   - LinkedIn only allows skills that exist in its catalog. Names with no
 *     suggestion are skipped and listed at the end (add those manually).
 *   - LinkedIn caps profiles at 50 skills total.
 *   - The script auto-dismisses the "Try Premium" upsell that pops up.
 */
(async function () {
    // ====== EDIT THIS LIST ======
    var skills = [
        "Python",
        "Linux",
        "PowerShell",
        "Active Directory",
        "Incident Response"
    ];
    // ============================

    var POLL = 60, TIMEOUT = 6000;

    function visible(el) { return el && el.offsetParent !== null; }

    function btnByText(txt) {
        return Array.prototype.slice.call(document.querySelectorAll('button'))
            .find(function (b) { return visible(b) && b.innerText.trim() === txt; });
    }

    function getInput() { return document.querySelector('input[placeholder^="Skill"]'); }

    function options() {
        return Array.prototype.slice.call(document.querySelectorAll('[role="option"]'))
            .filter(visible);
    }

    function baseName(t) { return t.toLowerCase().replace(/\s*\(.*$/, '').trim(); }

    function setValue(input, val) {
        var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, val);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
    }

    function findAddTrigger() {
        return Array.prototype.slice.call(document.querySelectorAll('button, a'))
            .find(function (el) {
                if (!visible(el)) return false;
                var txt = (el.innerText || '') + ' ' + (el.getAttribute('aria-label') || '');
                return /add.*skill/i.test(txt);
            });
    }

    function closeUpsell() {
        var dialogs = document.querySelectorAll('[role="dialog"], .artdeco-modal');
        for (var i = 0; i < dialogs.length; i++) {
            var d = dialogs[i];
            if (!visible(d)) continue;
            if (!/premium|try it free|free trial|on a roll/i.test(d.innerText)) continue;
            var x = d.querySelector('button[aria-label*="Dismiss" i], button[aria-label*="Close" i]');
            if (x) { x.click(); return true; }
        }
        return false;
    }

    function waitFor(getter) {
        return new Promise(function (resolve, reject) {
            var start = Date.now();
            (function poll() {
                closeUpsell();
                var el;
                try { el = getter(); } catch (e) {}
                if (el) return resolve(el);
                if (Date.now() - start > TIMEOUT) return reject(new Error("timeout"));
                setTimeout(poll, POLL);
            })();
        });
    }

    var janitor = setInterval(closeUpsell, 100);
    var added = 0, skipped = [], fuzzy = [];

    try {
        for (var s = 0; s < skills.length; s++) {
            var skill = skills[s].trim();
            if (!skill) continue;
            console.log("Adding (" + (s + 1) + "/" + skills.length + "): " + skill);

            try {
                // 1. Ensure the Add-skill modal is open
                if (!getInput()) {
                    var trig = findAddTrigger();
                    if (!trig) throw new Error("no Add-skill button found");
                    trig.click();
                }
                var input = await waitFor(getInput);

                // 2. Type the skill, wait for suggestions
                setValue(input, skill);
                await waitFor(function () { return options().length ? true : null; });

                // 3. Exact base-name match preferred, else top suggestion
                var opts = options();
                var exact = opts.find(function (o) { return baseName(o.innerText) === skill.toLowerCase(); });
                var choice = exact || opts[0];
                var chosen = choice.innerText.trim();
                choice.click();

                // 4. Save, wait for modal to close
                (await waitFor(function () { return btnByText('Save'); })).click();
                await waitFor(function () { return getInput() ? null : true; });

                added++;
                if (exact) {
                    console.log("  added: " + chosen);
                } else {
                    console.log("  added (closest match - verify!): " + chosen);
                    fuzzy.push(skill + " -> " + chosen);
                }
                await new Promise(function (r) { setTimeout(r, 500); });
            } catch (e) {
                console.log("  skipped: " + skill + " (" + e.message + ")");
                skipped.push(skill);
                closeUpsell();
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                await new Promise(function (r) { setTimeout(r, 600); });
            }
        }
    } finally {
        clearInterval(janitor);
    }

    console.log("==== DONE ====");
    console.log("Added " + added + " of " + skills.length + ".");
    if (fuzzy.length)   console.log("Verify these (closest match): " + fuzzy.join("; "));
    if (skipped.length) console.log("Skipped (add manually): " + skipped.join(", "));
})();
