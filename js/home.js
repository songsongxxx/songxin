document.addEventListener('DOMContentLoaded', function () {
    const container = document.querySelector('.tilt__container');
    const content = document.querySelector('.tilt__content');

    // tilt only if elements exist
    if (container && content && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
        container.addEventListener('mousemove', function (event) {
            const { width, left } = container.getBoundingClientRect();
            const tiltY = (event.clientX - left - width / 2) / (width / 2) * 12;
            content.style.setProperty('--tiltY', `${tiltY}deg`);
        });
        container.addEventListener('mouseleave', function () {
            content.style.setProperty('--tiltX', '0deg');
            content.style.setProperty('--tiltY', '0deg');
        });
    }

    // Hover preview
    const preview = document.getElementById('hover-preview');
    let pImg = document.getElementById('hover-preview-img');
    const pCap = document.getElementById('hover-preview-caption');

    const link = preview.querySelector('.preview-link');
    const close = preview.querySelector('.preview-close');
    let hideTimer;
    let activeProject;

    let pendingImage;
    async function showPreview(a, tapped = false) {
        hidePreview();
        activeProject = a;
        const image = new Image();
        pendingImage = image;
        image.src = a.dataset.img;
        try {
            await image.decode();
        } catch {
            if (pendingImage === image) {
                hidePreview();
                if (tapped) location.assign(a.getAttribute('href'));
            }
            return;
        }
        if (pendingImage !== image) return;
        pendingImage = null;
        image.id = pImg.id;
        pImg.replaceWith(image);
        pImg = image;
        link.href = a.getAttribute('href');
        link.tabIndex = tapped ? 0 : -1;
        preview.classList.toggle('touch-preview', tapped);
        const title = a.dataset.caption || a.dataset.title || '';
        const year = a.dataset.year || '';
        preview.style.setProperty('--preview-accent', a.dataset.accent);
        pImg.alt = title || 'project image';

        pCap.replaceChildren();
        const t = document.createElement('span');
        t.className = 'hp-title';
        t.textContent = title;
        pCap.appendChild(t);

        if (year) {
            const y = document.createElement('span');
            y.className = 'hp-year';
            y.textContent = ` · ${year}`;
            pCap.appendChild(y);
        }

        preview.classList.add('show');
        preview.setAttribute('aria-hidden', 'false');
        document.body.classList.add('preview-open');
        if (tapped) link.focus({ preventScroll: true });
    }

    function hidePreview() {
        pendingImage = null;
        clearTimeout(hideTimer);
        const restoreFocus = preview.contains(document.activeElement);
        preview.classList.remove('show', 'touch-preview');
        if (restoreFocus) activeProject?.focus();
        activeProject = null;
        link.removeAttribute('href');
        link.tabIndex = -1;
        preview.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('preview-open');
    }

    function scheduleHide() {
        if (!preview.classList.contains('touch-preview')) {
            if (pendingImage) {
                hidePreview();
                return;
            }
            clearTimeout(hideTimer);
            hideTimer = setTimeout(hidePreview, 180);
        }
    }

    document.querySelectorAll('.svg__container a[data-img]').forEach(a => {
        let touchInput = false;
        a.addEventListener('pointerdown', e => { touchInput = e.pointerType !== 'mouse'; });
        a.addEventListener('pointerenter', e => {
            if (e.pointerType === 'mouse') showPreview(a);
        });
        a.addEventListener('pointerleave', e => {
            if (e.pointerType === 'mouse') scheduleHide();
        });
        a.addEventListener('click', e => {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            if (!touchInput && !matchMedia('(hover: none)').matches) return;
            e.preventDefault();
            showPreview(a, true);
        });
    });
    link.addEventListener('pointerenter', () => clearTimeout(hideTimer));
    link.addEventListener('pointerleave', e => {
        if (e.pointerType === 'mouse' && !preview.classList.contains('touch-preview')) {
            hidePreview();
        }
    });
    window.addEventListener('blur', hidePreview);
    close.addEventListener('click', hidePreview);
    preview.addEventListener('click', e => {
        if (e.target === preview) hidePreview();
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && activeProject) hidePreview();
    });
    window.addEventListener('pageshow', hidePreview);

});
