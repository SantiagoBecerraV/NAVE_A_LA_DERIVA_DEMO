const TIME_LIMIT = 1000; // milliseconds

// Runs the code in a Web Worker: a separate thread that we can stop at any time.
export function runCode(job) {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    let timer;

    function finish(result) {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    }

    worker.onmessage = ({ data }) => {
      if (data !== 'ready') return finish(data);
      // Loading the worker does not count, only the player's code.
      timer = setTimeout(() => finish({ error: { name: 'Timeout' } }), TIME_LIMIT);
      worker.postMessage(job);
    };
    worker.onerror = (event) => finish({ error: { name: 'WorkerError', message: event.message } });
  });
}
