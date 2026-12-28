# BetterExport

BetterExport offers a one click tool to export and backup your Betterhelp sessions including all files and worksheets shared.
I created this tool after realizing that there was no good way to preserve the entire conversation history with my therapist after finishing my process with them.

*Unofficial. Not affiliated with or endorsed by BetterHelp.*

## What you get

- `sessions.html`: your sessions. Click images, files and worksheets to open them and play audio right on the page.
- Starred messages: **Show starred messages** works in `sessions.html`.
- `snapshots.html`: your Wellness Snapshot history.
- `files/`: the attachments and worksheets.

## Browser support

- **Chrome** on a computer: supported.
- **Edge, Brave and other Chromium browsers:** should work, but haven't been tested. Use their own extensions page (for example `edge://extensions`).
- **Firefox, Safari and phones:** not supported.

## Install (Chrome, on a computer)

1. On this GitHub page, click **Code → Download ZIP**, or [download the latest version from the releases page](https://github.com/GaviLazan/BetterExport/releases/latest).
2. Unzip it somewhere you'll keep it. Deleting or moving the folder breaks the extension.
3. In Chrome, go to `chrome://extensions`.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and choose the unzipped folder (the one containing `manifest.json`).

Tip: click the puzzle icon in the toolbar and pin BetterExport.

## Use

1. Log in to BetterHelp and open your sessions.
2. Open the Worksheets sidebar.
3. Click the BetterExport button. It loads your older messages for you.
4. Keep the tab open until it says **done**. Long histories take a few minutes.
5. **Unzip** the downloaded file, then open `sessions.html`.

## How it works

When you click the button, BetterExport finds the attachment and worksheet links on your sessions page and downloads those files while you're logged in. It then makes offline copies of the pages and packs everything into a ZIP in your browser.

It has no server of its own and collects nothing. It only connects to BetterHelp and to where BetterHelp stores your files. The code is short, so you (or a friend) can check it.

## Good to know

- This is a copy for reading, not a working version of the site. Things like scheduling and sending messages don't work, and neither do some other links and buttons.
- The saved pages load some styling and pictures from BetterHelp, so they may look plainer offline.
- Worksheets marked **New** are saved blank, since you haven't filled them in.
- BetterHelp can change its site at any time, which may break this.
- If you click on the extension and a `!` appears on the button, that means you're not on `www.betterhelp.com`.

## Version and updates

To check if there are updates, right-click the BetterExport icon to see your version number, then compare to the latest release version on this GitHub page.

### To update:
1.  Download the new version
2.  Unzip the file and replace the existing folder's contents
3.  In Chrome right click on the extension's icon → "manage extension"
4.  Click on the ⟳ reload icon on the top right corner (across from the "BetterExport" title and icon).

## Please note

**Use of BetterExport is at your own risk and you are responsible for how you use it.** It comes with no warranty. Check that your export is complete before relying on it, and make sure your use follows BetterHelp's terms.

Your export contains very private information and is **not encrypted**. Store it somewhere safe and think twice before sharing it. Never attach it, or screenshots of it, to a GitHub issue.
