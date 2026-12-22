let runtime;

async function initialize() {
  if (!runtime) {
    runtime = (async () => {
      importScripts('./wasm_exec.js');
      const go = new Go();
      const bytes = await fetch('./engine.wasm').then(response => {
        if (!response.ok) throw new Error('The art engine could not be loaded.');
        return response.arrayBuffer();
      });
      const { instance } = await WebAssembly.instantiate(bytes, go.importObject);
      // The Go program remains available until the worker is terminated.
      go.run(instance).catch(error => postMessage({ type: 'error', message: error.message }));
      if (typeof self.generateMeanderArtwork !== 'function') throw new Error('The art engine did not initialize.');
    })();
  }
  return runtime;
}

self.onmessage = async event => {
  const { route, title, time, energy } = event.data;
  try {
    postMessage({ type:'progress', message:'Loading the art engine…' });
    await initialize();
    const response = await fetch(`./routes/${route}.osm`);
    if (!response.ok) throw new Error('This route could not be loaded.');
    const xml = await response.text();
    postMessage({ type:'progress', message:'Building and scoring 28 compositions…' });
    const result = JSON.parse(self.generateMeanderArtwork(xml, `${route}.osm`, title, time, energy));
    if (result.error) throw new Error(result.error);
    postMessage({ type:'result', result });
  } catch (error) { postMessage({ type:'error', message:error.message || 'Artwork generation failed.' }); }
};
