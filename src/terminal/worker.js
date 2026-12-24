import { executeCode } from './executeCode.js';

self.onmessage = (event) => {
  const result = executeCode(event.data);
  try {
    self.postMessage(result);
  } catch {
    // Some values, like functions, cannot travel between threads.
    self.postMessage({ error: { name: 'UnreadableValue' } });
  }
};

// Tells the main thread that the time limit can start.
self.postMessage('ready');
