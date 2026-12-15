# songxin
## Local preview

Serve the repository over HTTP, for example with `python -m http.server 8000 --bind 127.0.0.1`. Open `http://127.0.0.1:8000/`. The About page loads ES modules, WebAssembly and the GLB model from the same origin.

## Updating the site

- Run `node tools/build-css.cjs` after changing the source styles listed in that script. Commit the generated `css/project.css` and `css/shared.css` alongside the sources.
- The About page uses Three.js 0.187.0 and the glTF Draco decoder from the same package. To rebuild, install `three@0.187.0` and `esbuild@0.27.3` in a separate temporary directory, copy `tools/build-scene.cjs` there and run the script from the repository root using its absolute path. Keep the license files with the local assets.
- Keep full-resolution photographs in `data-full`. Use a WebP preview in `src` or `data-src` for images inside a collection. Preserve the original PNGs for the homepage sculpture.
- The HTML content security policy allows local scripts. Keep new scripts in separate files. The About page also permits the Draco worker and WebAssembly, and Familiars permits the YouTube player.
- When publishing, check **Settings → Pages → Enforce HTTPS** in GitHub. Homepage and project canonical URLs use `https://songxin.site/`.
