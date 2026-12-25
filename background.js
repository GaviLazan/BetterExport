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
