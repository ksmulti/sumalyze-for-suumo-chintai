document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('open-docs-btn');

  btn.addEventListener('click', () => {
    // GitHub Pagesの説明ページURL
    const docsUrl = 'https://ksmulti.github.io/easy-chrome-suumo-extension/';
    
    // 別タブでURLを開く
    window.open(docsUrl, '_blank');
    
    // ボタンのクリックアニメーション効果
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => {
      btn.style.transform = '';
    }, 100);
  });
});
