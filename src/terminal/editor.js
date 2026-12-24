// Loaded only when a terminal opens, because Monaco is big.
// We import just the editor features we use.
import { editor } from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/features/bracketMatching/register.js';
import 'monaco-editor/features/clipboard/register.js';
import 'monaco-editor/features/comment/register.js';
import 'monaco-editor/features/toggleTabFocusMode/register.js';
import 'monaco-editor/features/wordOperations/register.js';
import 'monaco-editor/languages/definitions/javascript/register.js';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };

export function createEditor(container) {
  const codeEditor = editor.create(container, {
    model: null,
    theme: 'vs-dark',
    ariaLabel: 'Editor de código. Pulsa Control + M para salir con el tabulador.',
    automaticLayout: true,
    fontSize: 16,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
  });
  // One model (text and undo history) per puzzle, so each terminal keeps its code.
  const models = new Map();

  return {
    focus: () => codeEditor.focus(),
    getCode: () => codeEditor.getValue(),
    showPuzzle(puzzle) {
      if (!models.has(puzzle)) {
        const model = editor.createModel(puzzle.starterCode, 'javascript');
        model.updateOptions({ tabSize: 2 });
        models.set(puzzle, model);
      }
      codeEditor.setModel(models.get(puzzle));
    },
  };
}
