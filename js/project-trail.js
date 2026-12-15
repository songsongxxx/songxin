(() => {
  const prefix = 'songxin:project-visit:' + new URL('.', location.href).pathname;
  const home = document.querySelector('.mobile-home .svg__container');
  if (!home) {
    const key = prefix + location.pathname.split('/').pop();
    function record() {
      try {
        if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, String(Date.now()));
      } catch { /* Storage can be disabled in private browsing. */ }
    }
    if (document.prerendering) document.addEventListener('prerenderingchange', record, { once: true });
    else record();
    return;
  }

  const titles = home.querySelectorAll('.project-title');
  function updateVisitedTitles() {
    for (const title of titles) {
      const anchor = title.closest('a');
      const file = new URL(anchor.getAttribute('href'), location.href).pathname.split('/').pop();
      try {
        title.classList.toggle('visited-title', !!sessionStorage.getItem(prefix + file));
      } catch { return; }
    }
  }
  window.addEventListener('pageshow', updateVisitedTitles);
  window.addEventListener('storage', updateVisitedTitles);
  updateVisitedTitles();
})();
