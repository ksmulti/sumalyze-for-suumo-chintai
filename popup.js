document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('action-btn');
  const responseMsg = document.getElementById('response-msg');

  btn.addEventListener('click', () => {
    responseMsg.textContent = '✨ 拡張機能が正常に動作しています！';
    responseMsg.classList.add('show');
    
    // ボタンのクリックアニメーション効果
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => {
      btn.style.transform = '';
    }, 100);
  });
});
