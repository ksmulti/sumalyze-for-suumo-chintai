// SUUMO データ抽出専用 コンテンツスクリプト
// DOM注入は行わず、サイドパネルからのリクエストに応答してデータを返す

(function () {
  'use strict';

  // 1. 築年月要素を取得する関数
  function getBuildDateInfo() {
    const ths = Array.from(document.querySelectorAll('th'));
    const th = ths.find(el => el.textContent.trim() === '築年月');
    if (!th) return null;

    const td = th.nextElementSibling;
    if (!td) return null;

    return {
      text: td.textContent.trim(),
      element: td
    };
  }

  // 2. 築年月のテキストをパースする関数
  function parseBuildDate(text) {
    if (text.includes('新築')) {
      return { isNew: true };
    }
    // 例：「2024年4月」または「1999年3月」などをパース
    const match = text.match(/(\d+)年\s*(\d+)月/);
    if (match) {
      return {
        year: parseInt(match[1], 10),
        month: parseInt(match[2], 10),
        isNew: false
      };
    }
    return null;
  }

  // 3. 築年数を計算する関数
  function calculateAge(buildDate) {
    if (!buildDate) return null;
    if (buildDate.isNew) {
      return '新築';
    }

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 0〜11 を 1〜12 に変換

    // 月単位での差分を計算
    const diffMonths = (currentYear - buildDate.year) * 12 + (currentMonth - buildDate.month);
    
    if (diffMonths < 0) {
      return '新築';
    }

    const years = Math.floor(diffMonths / 12);
    const months = diffMonths % 12;

    if (years === 0 && months === 0) {
      return '新築';
    }

    let ageStr = '築';
    if (years > 0) {
      ageStr += `${years}年`;
    }
    if (months > 0) {
      ageStr += `${months}ヶ月`;
    }
    return `${ageStr} (${diffMonths}ヶ月)`;
  }

  // 3b. 賃料・管理費・敷金などのパース関数
  function getRent() {
    const el = document.querySelector('.property_view_note-emphasis');
    if (!el) return 0;
    const text = el.textContent.trim();
    const match = text.match(/([0-9.]+)\s*万円/);
    if (match) {
      return parseFloat(match[1]) * 10000;
    }
    const rawMatch = text.match(/([0-9,]+)\s*円/);
    if (rawMatch) {
      return parseInt(rawMatch[1].replace(/,/g, ''), 10);
    }
    return 0;
  }

  function getAdminFee() {
    const spans = Array.from(document.querySelectorAll('.property_view_note-info span'));
    const adminSpan = spans.find(span => span.textContent.includes('管理費・共益費'));
    if (!adminSpan) return 0;
    const text = adminSpan.textContent.trim();
    const match = text.match(/管理費・共益費:\s*([0-9,]+)\s*円/);
    if (match) {
      return parseInt(match[1].replace(/,/g, ''), 10);
    }
    return 0;
  }

  function parseDepositOrKeyMoney(text, rent) {
    const val = text.split(':')[1]?.trim() || text.trim();
    if (!val || val === '-') return 0;

    const monthMatch = val.match(/([0-9.]+)\s*ヶ月/);
    if (monthMatch) {
      return rent * parseFloat(monthMatch[1]);
    }
    const manMatch = val.match(/([0-9.]+)\s*万円/);
    if (manMatch) {
      return parseFloat(manMatch[1]) * 10000;
    }
    const yenMatch = val.match(/([0-9,]+)\s*円/);
    if (yenMatch) {
      return parseInt(yenMatch[1].replace(/,/g, ''), 10);
    }
    return 0;
  }

  function getDepositKeyMoney(rent) {
    const spans = Array.from(document.querySelectorAll('.property_view_note-info span'));
    let deposit = 0;
    let keyMoney = 0;
    let guarantee = 0;

    spans.forEach(span => {
      const txt = span.textContent.trim();
      if (txt.startsWith('敷金:')) {
        deposit = parseDepositOrKeyMoney(txt, rent);
      } else if (txt.startsWith('礼金:')) {
        keyMoney = parseDepositOrKeyMoney(txt, rent);
      } else if (txt.startsWith('保証金:')) {
        guarantee = parseDepositOrKeyMoney(txt, rent);
      }
    });

    return { deposit, keyMoney, guarantee };
  }

  function getOtherInitialCost() {
    const ths = Array.from(document.querySelectorAll('.data_table th'));
    const th = ths.find(el => el.textContent.trim() === 'ほか初期費用');
    if (!th) return 0;
    const td = th.nextElementSibling;
    if (!td) return 0;
    const text = td.textContent.trim();

    const totalManMatch = text.match(/合計\s*([0-9.]+)\s*万円/);
    if (totalManMatch) {
      return parseFloat(totalManMatch[1]) * 10000;
    }
    const totalYenMatch = text.match(/合計\s*([0-9,]+)\s*円/);
    if (totalYenMatch) {
      return parseInt(totalYenMatch[1].replace(/,/g, ''), 10);
    }
    return 0;
  }

  function getGuarantorCompanyFee(rent, adminFee) {
    const ths = Array.from(document.querySelectorAll('.data_table th'));
    const th = ths.find(el => el.textContent.trim() === '保証会社');
    if (!th) return 0;
    const td = th.nextElementSibling;
    if (!td) return 0;
    const text = td.textContent.trim();

    const match = text.match(/初回保証料[：:]\s*([^\s　]+)/);
    if (!match) return 0;

    const feeDesc = match[1];

    const totalPercentMatch = feeDesc.match(/総賃料の\s*([0-9.]+)\s*[％%]/);
    if (totalPercentMatch) {
      return (rent + adminFee) * (parseFloat(totalPercentMatch[1]) / 100);
    }

    const rentPercentMatch = feeDesc.match(/賃料の\s*([0-9.]+)\s*[％%]/);
    if (rentPercentMatch) {
      return rent * (parseFloat(rentPercentMatch[1]) / 100);
    }

    const fixedMatch = feeDesc.match(/([0-9.,]+)\s*円/);
    if (fixedMatch) {
      return parseInt(fixedMatch[1].replace(/[.,]/g, ''), 10);
    }

    return 0;
  }

  // 汎用的なテーブル/リストセル値取得関数
  function getTableCellValue(label) {
    // th/td の組み合わせを探す
    const ths = Array.from(document.querySelectorAll('th'));
    const th = ths.find(el => el.textContent.trim() === label);
    if (th && th.nextElementSibling) {
      return th.nextElementSibling.textContent.trim().replace(/\s+/g, ' ');
    }

    // dt/dd の組み合わせを探す
    const dts = Array.from(document.querySelectorAll('dt'));
    const dt = dts.find(el => el.textContent.trim() === label);
    if (dt && dt.nextElementSibling) {
      return dt.nextElementSibling.textContent.trim().replace(/\s+/g, ' ');
    }

    return null;
  }

  function getAddress() {
    const ths = Array.from(document.querySelectorAll('th'));
    const th = ths.find(el => el.textContent.trim() === '所在地');
    if (!th) return null;
    const td = th.nextElementSibling;
    if (!td) return null;
    return td.textContent.trim();
  }

  // 物件名を取得
  function getPropertyName() {
    const el = document.querySelector('.section_h1-header-title');
    if (el) return el.textContent.trim();
    const h1 = document.querySelector('h1');
    if (h1) return h1.textContent.trim();
    return null;
  }

  // ページからすべてのデータを抽出
  function extractAllData() {
    const buildDateInfo = getBuildDateInfo();
    let buildDateText = null;
    let ageStr = null;

    if (buildDateInfo) {
      buildDateText = buildDateInfo.text;
      const parsedDate = parseBuildDate(buildDateInfo.text);
      ageStr = calculateAge(parsedDate);
    }

    const rent = getRent();
    const adminFee = getAdminFee();
    const { deposit, keyMoney, guarantee } = getDepositKeyMoney(rent);
    const otherCost = getOtherInitialCost();
    const guarantorFee = getGuarantorCompanyFee(rent, adminFee);
    const agencyFee = rent * 1.1; // 仲介手数料 (1.1ヶ月分)
    const totalCost = deposit + keyMoney + guarantee + otherCost + rent + adminFee + guarantorFee + agencyFee;
    const address = getAddress();
    const propertyName = getPropertyName();

    // 追加項目
    const layout = getTableCellValue('間取り');
    const area = getTableCellValue('専有面積');
    const floor = getTableCellValue('階建') || getTableCellValue('階');
    const direction = getTableCellValue('向き');

    return {
      propertyName,
      buildDateText,
      ageStr,
      rent,
      adminFee,
      deposit,
      keyMoney,
      guarantee,
      otherCost,
      guarantorFee,
      agencyFee,
      totalCost,
      address,
      layout,
      area,
      floor,
      direction,
      url: location.href
    };
  }

  // メッセージリスナー：サイドパネルからのリクエストに応答
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'getData') {
      try {
        const data = extractAllData();
        sendResponse({ success: true, data });
      } catch (e) {
        console.error('Sumalyze for SUUMO賃貸: データ抽出エラー', e);
        sendResponse({ success: false, error: e.message });
      }
    }
    return true; // 非同期レスポンスを有効にする
  });

})();
