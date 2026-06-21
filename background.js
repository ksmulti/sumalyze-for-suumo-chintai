// Easy Suumo Extension - Background Service Worker
// Side Panel の制御とメッセージ中継を担当

// アイコンクリック時にサイドパネルを開く設定
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Side Panel behavior error:', error));

// タブが更新されたときにサイドパネルに通知
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // サイドパネルにタブ更新を通知
    chrome.runtime.sendMessage({
      type: 'tabUpdated',
      tabId: tabId,
      url: tab.url
    }).catch(() => {
      // サイドパネルが開いていない場合は無視
    });
  }
});

// アクティブタブが切り替わったときにサイドパネルに通知
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (chrome.runtime.lastError) return;
    chrome.runtime.sendMessage({
      type: 'tabActivated',
      tabId: activeInfo.tabId,
      url: tab.url || ''
    }).catch(() => {
      // サイドパネルが開いていない場合は無視
    });
  });
});
