import { getFeedback } from './getFeedback.js';
import { runCode } from './runCode.js';

// Controls the terminal window: shows a puzzle, runs the code and shows the result.
export function createTerminal({ onSolved, onFailed, onClose }) {
  const dialog = document.querySelector('#terminal');
  const container = document.querySelector('#editor');
  const hint = document.querySelector('#hint');
  const stepsHint = document.querySelector('#steps-hint');
  const runButton = document.querySelector('#run');
  const output = document.querySelector('#output');
  let editor = null;
  let puzzle = null;
  const seenHints = new Set(); // puzzles whose first hint the player already opened

  function show(message, status = '') {
    output.textContent = message;
    output.dataset.status = status;
  }

  // Writes a text and shows the words between ` marks as code.
  function showText(element, text) {
    const parts = text.split('`').map((part, index) => {
      if (index % 2 === 0) return part;
      const code = document.createElement('code');
      code.textContent = part;
      return code;
    });
    element.replaceChildren(...parts);
  }

  function showSteps() {
    const items = puzzle.steps.map((step) => {
      const item = document.createElement('li');
      showText(item, step);
      return item;
    });
    document.querySelector('#terminal-steps').replaceChildren(...items);
    stepsHint.hidden = false;
  }

  function showInstructions() {
    document.querySelector('#terminal-title').textContent = puzzle.title;
    document.querySelector('#file-name').textContent = `${puzzle.functionName}.js`;
    document.querySelector('#terminal-example').textContent = puzzle.example;
    showText(document.querySelector('#terminal-tip'), puzzle.tip);
    showText(document.querySelector('#terminal-challenge'), puzzle.challenge);
    // The player decides when to see the hints.
    hint.open = false;
    stepsHint.open = false;
    stepsHint.hidden = true;
    if (seenHints.has(puzzle)) showSteps();
  }

  async function loadEditor() {
    runButton.disabled = true;
    show('Cargando el editor…');
    try {
      const { createEditor } = await import('./editor.js');
      // The player may close and reopen the terminal while it loads.
      if (editor) return;
      editor = createEditor(container);
      runButton.disabled = false;
      show('');
    } catch (error) {
      console.error(error);
      show('No se pudo cargar el editor. Cierra la terminal y vuelve a abrirla.', 'error');
    }
  }

  // The first hint unlocks the second one. The puzzles of level 1 do not have it.
  hint.addEventListener('toggle', () => {
    if (!hint.open || !puzzle.steps) return;
    seenHints.add(puzzle);
    showSteps();
  });

  runButton.addEventListener('click', async () => {
    // The player may open another terminal before the code ends.
    const runPuzzle = puzzle;
    runButton.disabled = true;
    show('Ejecutando…');
    const result = await runCode({
      code: editor.getCode(),
      functionName: runPuzzle.functionName,
      argsList: runPuzzle.cases.map(({ args }) => args),
    });
    const { solved, message } = getFeedback(runPuzzle, result);
    let consequence = '';
    if (solved) onSolved(runPuzzle);
    else consequence = onFailed(runPuzzle);
    if (puzzle === runPuzzle) show(message + consequence, solved ? 'success' : 'error');
    runButton.disabled = false;
  });

  document.querySelector('#close-terminal').addEventListener('click', () => dialog.close());
  // Runs for the button and for Esc.
  dialog.addEventListener('close', onClose);

  async function open(newPuzzle) {
    puzzle = newPuzzle;
    showInstructions();
    show('');
    dialog.showModal();
    if (!editor) await loadEditor();
    editor?.showPuzzle(puzzle);
    if (dialog.open) editor?.focus();
  }

  return { open };
}
