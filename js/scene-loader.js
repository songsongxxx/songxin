const loading = document.getElementById('loading');
loading.hidden = false;
// Keep the biography and CV usable if WebGL or the model is unavailable.
const timeout = setTimeout(() => { loading.hidden = true; }, 8000);
try {
    await import('./about.js');
} catch (error) {
    clearTimeout(timeout);
    loading.hidden = true;
    console.warn('3D scene unavailable', error);
}
