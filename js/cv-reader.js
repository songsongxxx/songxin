(() => {
  const book = document.querySelector('.cv-book');
  if (!book || typeof HTMLDialogElement === 'undefined') return;

  const pages = ['assets/about/cv/page-1.png', 'assets/about/cv/page-2.png', 'assets/about/cv/page-3.png'];
  const reader = document.createElement('dialog');
  reader.className = 'cv-reader';
  reader.setAttribute('aria-labelledby', 'cv-heading');
  reader.innerHTML = `
    <header class="cv-bar">
      <h2 id="cv-heading">Song Xin</h2>
      <a class="cv-download" download="Song Xin - CV.pdf">Download PDF ↓</a>
      <button type="button" class="cv-close" aria-label="Close CV" autofocus>×</button>
    </header>
    <div class="cv-paper">
      <button class="cv-magnify" type="button" aria-label="Enlarge page" aria-pressed="false">
        <img class="cv-page" alt="">
      </button>
      <p class="cv-error" hidden>Page preview unavailable. <a>Open the PDF</a></p>
    </div>
    <footer class="cv-bar cv-pagination">
      <button type="button" class="cv-prev">‹ Previous</button>
      <output aria-live="polite"></output>
      <button type="button" class="cv-next">Next ›</button>
    </footer>`;
  document.body.append(reader);
  book.setAttribute('aria-haspopup', 'dialog');

  const paper = reader.querySelector('.cv-paper');
  const magnify = reader.querySelector('.cv-magnify');
  const image = reader.querySelector('.cv-page');
  const status = reader.querySelector('output');
  const previous = reader.querySelector('.cv-prev');
  const next = reader.querySelector('.cv-next');
  const error = reader.querySelector('.cv-error');
  reader.querySelector('.cv-download').href = book.href;
  error.querySelector('a').href = book.href;
  let currentPage = 0;

  function showPage(index) {
    if (index < 0 || index >= pages.length) return;
    currentPage = index;
    error.hidden = true;
    magnify.hidden = false;
    image.alt = `Song Xin’s CV, page ${index + 1} of ${pages.length}`;
    image.src = pages[index];
    status.textContent = `${index + 1} / ${pages.length}`;
    previous.disabled = index === 0;
    next.disabled = index === pages.length - 1;
    paper.scrollTo(0, 0);
  }

  image.addEventListener('error', () => {
    magnify.hidden = true;
    error.hidden = false;
  });
  magnify.addEventListener('click', () => {
    const enlarged = magnify.getAttribute('aria-pressed') !== 'true';
    magnify.setAttribute('aria-pressed', String(enlarged));
  });
  book.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    reader.showModal();
    document.documentElement.classList.add('cv-reading');
    magnify.setAttribute('aria-pressed', 'false');
    showPage(0);
  });
  previous.addEventListener('click', () => showPage(currentPage - 1));
  next.addEventListener('click', () => showPage(currentPage + 1));
  reader.querySelector('.cv-close').addEventListener('click', () => reader.close());
  reader.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showPage(currentPage + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  reader.addEventListener('close', () => {
    document.documentElement.classList.remove('cv-reading');
    book.focus({ preventScroll: true });
  });
})();
