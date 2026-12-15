const fs = require('node:fs');
const path = require('node:path');
const three = path.dirname(require.resolve('three')) + '/..';
const dir = 'js/vendor';
fs.mkdirSync(dir + '/draco', { recursive: true });
const addons = ['loaders/DRACOLoader', 'loaders/GLTFLoader', 'controls/OrbitControls'];
const names = new Set(Array.from(fs.readFileSync('js/about.js','utf8').matchAll(/THREE\.(\w+)/g), m => m[1]));
const exportsList = addons.map(file => {
  const name = file.split('/')[1];
  names.delete(name);
  return 'export { '+name+' } from "three/addons/'+file+'.js";';
});
exportsList.push('export { '+[...names].join(', ')+' } from "three";');
require('esbuild').buildSync({
  stdin: { contents: exportsList.join('\n'), resolveDir: __dirname },
  bundle: true, format: 'esm', minify: true, outfile: dir + '/scene.js'
});
fs.copyFileSync(three+'/LICENSE',dir+'/THREE-LICENSE.txt');
for (const file of ['draco_decoder.wasm','draco_wasm_wrapper.js']) {
  fs.copyFileSync(three+'/examples/jsm/libs/draco/gltf/'+file, dir+'/draco/'+file);
}
