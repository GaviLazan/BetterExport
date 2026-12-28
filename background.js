// Runs the export when the toolbar button is clicked.
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.url?.startsWith('https://www.betterhelp.com/')) {
    await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    await chrome.action.setTitle({ tabId: tab.id, title: 'Open your BetterHelp sessions first' });
    return;
  }
  await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['zip.js', 'export.js'] });
});

// Right-click menu on the toolbar icon
const REPO = 'https://github.com/GaviLazan/BetterExport';
const LINKS = { updates: `${REPO}/releases`, github: REPO };

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    const { version } = chrome.runtime.getManifest();
    chrome.contextMenus.create({ id: 'updates', title: `Version ${version} - check for updates`, contexts: ['action'] });
    chrome.contextMenus.create({ id: 'github', title: 'View on GitHub', contexts: ['action'] });
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (LINKS[info.menuItemId]) chrome.tabs.create({ url: LINKS[info.menuItemId] });
});
