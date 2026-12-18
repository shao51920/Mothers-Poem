/* 诗文朗诵播放（独立小脚本，ES5，兼容微信旧内核）
 * 音频懒加载：页面打开时不请求 mp3，点击「朗诵」才创建 Audio 并播放。
 */
(function () {
  if (window.__recitationBound) return;
  window.__recitationBound = true;

  function init() {
    var btn = document.querySelector('[data-action="recitation"]');
    if (!btn) return;
    var src = btn.getAttribute('data-audio');
    if (!src) return;
    var audio = null;

    function setState(state) {
      if (btn.classList) {
        btn.classList.remove('playing');
        btn.classList.remove('loading');
        if (state === 'playing' || state === 'loading') btn.classList.add(state);
      }
      btn.textContent = state === 'playing' ? '暂停' : (state === 'loading' ? '加载中' : '朗诵');
      btn.setAttribute('aria-pressed', state === 'playing' ? 'true' : 'false');
      btn.setAttribute('aria-label', state === 'playing' ? '暂停朗诵' : '播放朗诵');
    }

    function ensureAudio() {
      if (audio) return audio;
      audio = new Audio();
      audio.preload = 'none';
      audio.src = src;
      audio.addEventListener('playing', function () { setState('playing'); });
      audio.addEventListener('pause', function () {
        if (!audio.ended) setState('idle');
      });
      audio.addEventListener('ended', function () {
        try { audio.currentTime = 0; } catch (e) {}
        setState('idle');
      });
      audio.addEventListener('error', function () { setState('idle'); });
      return audio;
    }

    setState('idle');
    btn.addEventListener('click', function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      var a = ensureAudio();
      if (!a.paused && !a.ended) {
        a.pause();
        setState('idle');
        return;
      }
      setState('loading');
      var promise = null;
      try { promise = a.play(); } catch (err) { setState('idle'); return; }
      if (promise && promise.then) {
        promise.then(function () { setState('playing'); }, function () { setState('idle'); });
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
