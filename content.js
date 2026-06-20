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
      if (parentRow && !parentRow.nextElementSibling?.classList.contains('easy-suumo-injected-row')) {
        const newRow = document.createElement('div');
        newRow.className = 'property_view_note-list easy-suumo-injected-row';
        newRow.style.marginTop = '4px';

        const ageSpan = document.createElement('span');
        ageSpan.style.color = '#e63040';
        ageSpan.style.fontWeight = 'bold';
        ageSpan.innerHTML = `築年数:&nbsp;${ageStr}`;

        newRow.appendChild(ageSpan);
        parentRow.parentNode.insertBefore(newRow, parentRow.nextSibling);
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
