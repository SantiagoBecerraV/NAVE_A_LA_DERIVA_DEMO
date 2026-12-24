import { getFeedback } from './getFeedback.js';
import { runCode } from './runCode.js';

// Controls the terminal window: shows the puzzle, runs the code and shows the result.
export function createTerminal(puzzle, { onSolved, onFailed, onClose }) {
  const dialog = document.querySelector('#terminal');
  const container = document.querySelector('#editor');
  const runButton = document.querySelector('#run');
  const output = document.querySelector('#output');
  let editor = null;

  document.querySelector('#terminal-title').textContent = puzzle.title;
  document.querySelector('#terminal-instructions').replaceChildren(
    ...puzzle.instructions.map((text) => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      return paragraph;
    }),
  );

  function show(message, status = '') {
    output.textContent = message;
    output.dataset.status = status;
  }

  async function loadEditor() {
    runButton.disabled = true;
    show('Cargando el editor…');
    try {
      const { createEditor } = await import('./editor.js');
      // The player may close and reopen the terminal while it loads.
      if (editor) return;
      editor = createEditor(container, puzzle.starterCode);
      runButton.disabled = false;
      show('');
    } catch (error) {
      console.error(error);
      show('No se pudo cargar el editor. Cierra la terminal y vuelve a abrirla.', 'error');
    }
  }

  runButton.addEventListener('click', async () => {
    runButton.disabled = true;
    show('Ejecutando…');
    const result = await runCode({
      code: editor.getValue(),
      functionName: puzzle.functionName,
      argsList: puzzle.cases.map(({ args }) => args),
    });
    const { solved, message } = getFeedback(puzzle, result);
    runButton.disabled = false;
    if (solved) {
      onSolved();
      show(message, 'success');
    } else {
      show(message + onFailed(), 'error');
    }
  });

  document.querySelector('#close-terminal').addEventListener('click', () => dialog.close());
  // Runs for the button and for Esc.
  dialog.addEventListener('close', onClose);

  async function open() {
    dialog.showModal();
    if (!editor) await loadEditor();
    if (dialog.open) editor?.focus();
  }

  return { open };
}
