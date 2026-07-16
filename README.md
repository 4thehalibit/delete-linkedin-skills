# LinkedIn Profile Skills Tools

Two console scripts for managing the skills on your own LinkedIn profile:

- **Remove** every skill in bulk.
- **Add** a list of skills in bulk.

## Browser compatibility
Supported in effectively all browsers.

## Setup (both scripts)

1. open your web browser and log in to LinkedIn;
2. go to _Me >> (scroll down) >> Skills >> Show all skills_
   (or [`https://www.linkedin.com/in/me/details/skills/`](https://www.linkedin.com/in/me/details/skills/));
3. open the browser's JavaScript console;
4. type `allow pasting` in the console and hit **enter** (only needed once);
5. paste the corresponding script and hit **enter** to run it.

## Removing skills

Use [`linkedin-skills-remover.js`](https://raw.githubusercontent.com/4thehalibit/delete-linkedin-skills/refs/heads/master/linkedin-skills-remover.js).
It deletes skills one at a time, handling the confirmation dialog and
auto-dismissing the "Try Premium" upsell. It re-runs safely if it stops early
(e.g. LinkedIn rate-limiting) — just paste it again to finish the rest.

## Adding skills

Use [`linkedin-skills-adder.js`](https://raw.githubusercontent.com/4thehalibit/delete-linkedin-skills/refs/heads/master/linkedin-skills-adder.js).
Edit the `skills` array near the top of the script, then paste and run.

- LinkedIn only allows skills that exist in its catalog. Names with no matching
  suggestion are **skipped** and printed at the end so you can add them manually.
- When the typed name isn't an exact match, the closest suggestion is used and
  flagged in the log as `(closest match - verify!)`.
- LinkedIn caps profiles at **50 skills** total.
- The "Try Premium" upsell is auto-dismissed while it runs.

Bam! New LinkedIn, new life.

> Done!
