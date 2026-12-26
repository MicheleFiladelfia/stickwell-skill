# On the phone: putting a site online and installing it

Read this when the user wants the site on a phone, as an app, or online.

A site made with the starter is already an app that can be installed. What it needs is an address that starts with `https://`: a phone does not install a file or a page of the computer at home.

## 1. Before it goes online

- **Publishing is the user’s decision.** Say who will be able to see it, ask, and wait for a yes. Then they upload it, or you do it with an account that they opened.
- Whoever has the address can read everything. Look for private material: names of teachers and courses, files that belong to others, in the lessons, in `claims` and in extra folders such as `code/`. plan.md, section 2, “Rights”.
- Only the folder of the site goes up, never the plan beside it. For others: without `local/`, `Open.command`, `Open.bat` and `Open.sh` ([ai.md](ai.md), section 6). Never a key.
- `node <skill>/scripts/make_icons.mjs <site>` after every change of `icon.svg`: a phone needs pictures as PNG. Without a browser it draws plain icons in the colours of `css/theme.css` and says so: run it again where a browser works, and it draws `icon.svg` itself. `check_content.mjs` says when they are missing or old.

## 2. Where

Any host for static files with https. The shortest way, checked on 25 December 2026 ([Netlify](https://docs.netlify.com/start/get-started-with-drop/)): sign in at app.netlify.com, open app.netlify.com/drop, drag the folder of the site onto the page. The address ends in `netlify.app`. The project may start as private: it has to be made public, or the phone cannot install it. A newer version: drag the folder onto “Production deploys” of the same project, so that the address stays, and with it the progress.

## 3. Installing

- **Android, Chrome:** open the address, tap somewhere, look around for half a minute. Then the home page and the settings show “Install as an app”. It is also in the menu of Chrome.
- **iPhone, Safari:** Share, then “Add to Home Screen”.

After the first visit it opens without a connection, except the AI.

## 4. What is different there

- **Progress belongs to the device and the address.** To sync automatically between computer and phone, open **Settings → Sync across devices** and paste a GitHub token with `Gists (Read & write)` permission (one secret Gist works for all your Stickwell sites; note that secret Gists are unlisted rather than private and include written answers and notes). Without it, you can still move progress manually via Progress → “Save a copy” / “Load a copy”.
- **A plan (Claude, Google, ChatGPT) does not work in a published page**, only an API key. Without one, “Copy it for an AI chat” copies the text with its context, for the app of the plan.
