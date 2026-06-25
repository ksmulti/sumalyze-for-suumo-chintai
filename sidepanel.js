// Sumalyze for SUUMO賃貸 - Side Panel JavaScript
// SUUMOページのデータを取得してサイドパネルに表示する

(function () {
  'use strict';

  // DOM要素の参照
  const els = {
    loadingState: document.getElementById('loading-state'),
    fallbackState: document.getElementById('fallback-state'),
    errorState: document.getElementById('error-state'),
    errorDetail: document.getElementById('error-detail'),
    propertyData: document.getElementById('property-data'),
    propertyName: document.getElementById('property-name'),
    ageValue: document.getElementById('age-value'),
    ageOriginal: document.getElementById('age-original'),
    layoutValue: document.getElementById('layout-value'),
    areaValue: document.getElementById('area-value'),
    floorValue: document.getElementById('floor-value'),
    directionValue: document.getElementById('direction-value'),
    costTotalValue: document.getElementById('cost-total-value'),
    costBreakdown: document.getElementById('cost-breakdown'),
    mapAddress: document.getElementById('map-address'),
    btnMap: document.getElementById('btn-map'),
    btnRefresh: document.getElementById('btn-refresh'),
    btnRetry: document.getElementById('btn-retry'),
    openDocsBtn: document.getElementById('open-docs-btn'),
  };

  // ===== 状態管理 =====

  function showState(stateName) {
    els.loadingState.classList.add('hidden');
    els.fallbackState.classList.add('hidden');
    els.errorState.classList.add('hidden');
    els.propertyData.classList.add('hidden');

    switch (stateName) {
      case 'loading':
        els.loadingState.classList.remove('hidden');
        break;
      case 'fallback':
        els.fallbackState.classList.remove('hidden');
        break;
      case 'error':
        els.errorState.classList.remove('hidden');
        break;
      case 'data':
        els.propertyData.classList.remove('hidden');
        break;
    }
  }

  // ===== SUUMO URL 判定 =====

  function isSuumoPropertyPage(url) {
    if (!url) return false;
    return url.startsWith('https://suumo.jp/chintai/') || url.startsWith('https://suumo.jp/chukomansion/');
  }

  // ===== データ取得 =====

  async function fetchDataFromTab() {
    showState('loading');

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab) {
        showState('fallback');
        return;
      }

      // URL が取得できる場合は事前チェック、取得できない場合はメッセージ送信を試みる
      if (tab.url && !isSuumoPropertyPage(tab.url)) {
        showState('fallback');
        return;
      }

      // content script にデータ取得リクエストを送信
      chrome.tabs.sendMessage(tab.id, { type: 'getData' }, (response) => {
        if (chrome.runtime.lastError) {
          // content script が注入されていない（SUUMOページ以外 or ページ未リロード）
          console.warn('Sumalyze for SUUMO賃貸: メッセージ送信エラー', chrome.runtime.lastError.message);
          showState('fallback');
          return;
        }

        if (response && response.success) {
          renderData(response.data);
        } else {
          showState('error');
          els.errorDetail.textContent = response?.error || 'データを取得できませんでした';
        }
      });
    } catch (e) {
      console.error('Sumalyze for SUUMO賃貸: タブ取得エラー', e);
      showState('error');
      els.errorDetail.textContent = e.message;
    }
  }

  // ===== データ表示 =====

  function formatYen(value) {
    if (value === 0) return '-';
    return Math.round(value).toLocaleString();
  }

  function formatManYen(value) {
    if (value === 0) return '-';
    const man = value / 10000;
    return man.toFixed(man % 1 === 0 ? 0 : 1) + '万円';
  }

  // 内訳行の色設定
  const breakdownColors = {
    deposit: '#818cf8', // indigo
    keyMoney: '#a78bfa', // violet
    guarantee: '#c084fc', // purple
    otherCost: '#f472b6', // pink
    rent: '#38bdf8', // sky
    adminFee: '#22d3ee', // cyan
    guarantorFee: '#fbbf24', // amber
    agencyFee: '#fb923c', // orange
  };

  function renderData(data) {
    // 物件名
    if (data.propertyName) {
      els.propertyName.textContent = data.propertyName;
      document.getElementById('property-name-card').classList.remove('hidden');
    } else {
      document.getElementById('property-name-card').classList.add('hidden');
    }

    // 築年数
    if (data.ageStr) {
      els.ageValue.textContent = data.ageStr;
    } else {
      els.ageValue.textContent = '-';
    }
    if (data.buildDateText) {
      els.ageOriginal.textContent = `築年月: ${data.buildDateText}`;
    } else {
      els.ageOriginal.textContent = '';
    }

    // 物件基本情報
    els.layoutValue.textContent = data.layout || '-';
    els.areaValue.textContent = data.area || '-';
    els.floorValue.textContent = data.floor || '-';
    els.directionValue.textContent = data.direction || '-';

    // 初期費用
    els.costTotalValue.textContent = formatYen(data.totalCost);

    // 内訳
    const breakdownItems = [
      { key: 'deposit', label: '敷金', value: data.deposit },
      { key: 'keyMoney', label: '礼金', value: data.keyMoney },
      { key: 'guarantee', label: '保証金', value: data.guarantee },
      { key: 'otherCost', label: 'ほか初期費用', value: data.otherCost },
      { key: 'rent', label: '前賃料', value: data.rent },
      { key: 'adminFee', label: '前管理費・共益費', value: data.adminFee },
      { key: 'guarantorFee', label: '保証会社 初回保証料', value: data.guarantorFee },
      { key: 'agencyFee', label: '仲介手数料 (1.1ヶ月)', value: data.agencyFee },
    ];

    els.costBreakdown.innerHTML = '';
    breakdownItems.forEach(item => {
      if (item.value <= 0) return;
      const row = document.createElement('div');
      row.className = 'cost-row';

      const color = breakdownColors[item.key] || '#94a3b8';

      row.innerHTML = `
        <span class="cost-row-label">
          <span class="cost-row-dot" style="background: ${color};"></span>
          ${item.label}
        </span>
        <span class="cost-row-value">${formatYen(item.value)}円</span>
      `;
      els.costBreakdown.appendChild(row);
    });

    // Google Map
    if (data.address) {
      els.mapAddress.textContent = `📍 ${data.address}`;
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.address)}`;
      els.btnMap.href = mapsUrl;
      document.getElementById('map-card').classList.remove('hidden');
    } else {
      document.getElementById('map-card').classList.add('hidden');
    }

    showState('data');
  }

  // ===== イベントリスナー =====

  // 更新ボタン
  els.btnRefresh.addEventListener('click', () => {
    fetchDataFromTab();
  });

  // 再試行ボタン
  els.btnRetry.addEventListener('click', () => {
    fetchDataFromTab();
  });

  // 説明ページリンク
  els.openDocsBtn.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://sumalyze-for-suumo-chintai.ksmulti.workers.dev/' });
  });

  // Background からのメッセージ（タブ更新/切り替え通知）を受信
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'tabUpdated' || message.type === 'tabActivated') {
      // 少し遅延させてページの読み込み完了を待つ
      setTimeout(() => {
        fetchDataFromTab();
      }, 300);
    }
  });

  // ===== 初期実行 =====
  fetchDataFromTab();

})();
