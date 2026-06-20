// SUUMO 築年数計算・表示拡張機能 コンテンツスクリプト

(function () {
  'use strict';

  // 二重実行を防ぐためのチェック
  if (window.hasEasySuumoRun) return;
  window.hasEasySuumoRun = true;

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

  function getAddress() {
    const ths = Array.from(document.querySelectorAll('.data_table th'));
    const th = ths.find(el => el.textContent.trim() === '所在地');
    if (!th) return null;
    const td = th.nextElementSibling;
    if (!td) return null;
    return td.textContent.trim();
  }

  // 4. 計算結果を画面に反映するメイン処理
  function injectBuildingAge() {
    const buildDateInfo = getBuildDateInfo();
    if (!buildDateInfo) {
      console.log('Easy Suumo: 築年月要素が見つかりませんでした。');
      return;
    }

    const parsedDate = parseBuildDate(buildDateInfo.text);
    const ageStr = calculateAge(parsedDate);
    if (!ageStr) {
      console.log('Easy Suumo: 築年月の解析または計算に失敗しました。', buildDateInfo.text);
      return;
    }

    // 4a. 築年月の「td」要素の下部に表示を挿入
    if (!buildDateInfo.element.querySelector('.easy-suumo-age')) {
      const ageDiv = document.createElement('div');
      ageDiv.className = 'easy-suumo-age';
      ageDiv.style.color = '#e63040';
      ageDiv.style.fontWeight = 'bold';
      ageDiv.style.fontSize = '0.9em';
      ageDiv.style.marginTop = '4px';
      ageDiv.textContent = ageStr;
      buildDateInfo.element.appendChild(ageDiv);
    }

    // 4b. 「敷引・償却」の下部に表示を挿入
    const spans = Array.from(document.querySelectorAll('span'));
    const shikihikiSpan = spans.find(span => span.textContent.includes('敷引・償却'));
    if (shikihikiSpan) {
      const parentRow = shikihikiSpan.closest('.property_view_note-list');
      if (parentRow) {
        // 築年数行の作成・挿入
        let ageRow = parentRow.parentNode.querySelector('.easy-suumo-injected-row-age');
        if (!ageRow) {
          ageRow = document.createElement('div');
          ageRow.className = 'property_view_note-list easy-suumo-injected-row-age';
          ageRow.style.marginTop = '4px';

          const ageSpan = document.createElement('span');
          ageSpan.style.color = '#e63040';
          ageSpan.style.fontWeight = 'bold';
          ageSpan.innerHTML = `築年数:&nbsp;${ageStr}`;

          ageRow.appendChild(ageSpan);
          parentRow.parentNode.insertBefore(ageRow, parentRow.nextSibling);
        }

        // 初期費用行の作成・挿入
        let costRow = parentRow.parentNode.querySelector('.easy-suumo-injected-row-cost');
        if (!costRow) {
          costRow = document.createElement('div');
          costRow.className = 'property_view_note-list easy-suumo-injected-row-cost';
          costRow.style.marginTop = '4px';

          const costSpan = document.createElement('span');
          costSpan.style.fontWeight = 'bold';

          // 各種費用の算出
          const rent = getRent();
          const adminFee = getAdminFee();
          const { deposit, keyMoney, guarantee } = getDepositKeyMoney(rent);
          const otherCost = getOtherInitialCost();
          const guarantorFee = getGuarantorCompanyFee(rent, adminFee);
          const agencyFee = rent * 1.1; // 仲介手数料 (1.1ヶ月分)

          // 総初期費用 (プランC)
          const totalCost = deposit + keyMoney + guarantee + otherCost + rent + adminFee + guarantorFee + agencyFee;

          // 内訳の文言作成 (万円単位に丸めて見やすくする)
          const details = [];
          if (deposit > 0) details.push(`敷:${(deposit/10000).toFixed(1).replace(/\.0$/, '')}万`);
          if (keyMoney > 0) details.push(`礼:${(keyMoney/10000).toFixed(1).replace(/\.0$/, '')}万`);
          if (guarantee > 0) details.push(`保証金:${(guarantee/10000).toFixed(1).replace(/\.0$/, '')}万`);
          if (otherCost > 0) details.push(`ほか初期:${(otherCost/10000).toFixed(1).replace(/\.0$/, '')}万`);
          details.push(`前賃料:${(rent/10000).toFixed(1).replace(/\.0$/, '')}万`);
          if (adminFee > 0) details.push(`前管理:${(adminFee/10000).toFixed(2).replace(/\.00$/, '')}万`);
          if (guarantorFee > 0) details.push(`保証料:${(guarantorFee/10000).toFixed(1).replace(/\.0$/, '')}万`);
          details.push(`仲介:${(agencyFee/10000).toFixed(2).replace(/\.00$/, '')}万`);

          const detailsStr = ` (内訳: ${details.join(', ')})`;

          // プレミアムなUI表示
          costSpan.innerHTML = `初期費用(目安):&nbsp;<span style="font-size: 1.1em; color: #e63040;">${Math.round(totalCost).toLocaleString()}円</span><span style="font-size: 0.85em; color: #666; font-weight: normal;">${detailsStr}</span>`;

          costRow.appendChild(costSpan);
          ageRow.parentNode.insertBefore(costRow, ageRow.nextSibling);
        }

        // 地図検索行の作成・挿入
        let mapRow = parentRow.parentNode.querySelector('.easy-suumo-injected-row-map');
        if (!mapRow) {
          const address = getAddress();
          if (address) {
            mapRow = document.createElement('div');
            mapRow.className = 'property_view_note-list easy-suumo-injected-row-map';
            mapRow.style.marginTop = '4px';

            const mapSpan = document.createElement('span');
            mapSpan.style.fontWeight = 'bold';

            const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(address)}`;

            mapSpan.innerHTML = `地図検索:&nbsp;<a href="${mapsUrl}" target="_blank" style="color: #0066cc; text-decoration: underline; font-size: 0.9em; font-weight: bold;">Google Mapでルート検索 (出発地: ${address})</a>`;

            mapRow.appendChild(mapSpan);
            costRow.parentNode.insertBefore(mapRow, costRow.nextSibling);
          }
        }
      }
    }
  }

  // 実行
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectBuildingAge);
  } else {
    injectBuildingAge();
  }

})();
