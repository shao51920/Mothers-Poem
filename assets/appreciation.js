/* AI 赏析面板开关（独立小脚本）
 * 为什么独立：微信内置浏览器（X5/TBS 旧内核）解析不了 app.js 里的新语法时，
 * 整份 app.js 会失效；赏析逻辑单独放这里、用最保守的 ES5 写法，
 * 不受 app.js 影响，也不受旧缓存里 app.js 版本的影响。
 * 面板显隐同时写 hidden 属性和 style.display，不只靠 CSS 的 [hidden] 规则。
 */
(function () {
  if (window.__appreciationBound) return;
  window.__appreciationBound = true;

  function init() {
    var btn = document.querySelector('[data-action="appreciation"]');
    var panel = document.querySelector('[data-appreciation-panel]');
    if (!btn || !panel) return;

    function isOpen() {
      return panel.style.display !== 'none' && !panel.hidden;
    }
    function open() {
      panel.hidden = false;
      panel.style.display = 'block';
      if (panel.classList) panel.classList.add('on');
      btn.setAttribute('aria-expanded', 'true');
    }
    function close() {
      panel.hidden = true;
      panel.style.display = 'none';
      if (panel.classList) panel.classList.remove('on');
      btn.setAttribute('aria-expanded', 'false');
    }

    // 初始状态：明确隐藏（不依赖 CSS 是否加载/生效）
    close();

    btn.addEventListener('click', function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (isOpen()) close(); else open();
    });

    var closeBtn = panel.querySelector('[data-appreciation-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        close();
      });
    }

    document.addEventListener('click', function (e) {
      if (!isOpen()) return;
      var t = e.target;
      if (t && (panel.contains(t) || btn.contains(t))) return;
      close();
    });

    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.keyCode === 27) && isOpen()) close();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
