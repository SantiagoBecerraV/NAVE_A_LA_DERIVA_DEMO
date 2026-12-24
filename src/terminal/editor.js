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

export function createEditor(container, code) {
  return editor.create(container, {
    value: code,
    language: 'javascript',
    theme: 'vs-dark',
    ariaLabel: 'Editor de código. Pulsa Control + M para salir con el tabulador.',
    automaticLayout: true,
    fontSize: 16,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    tabSize: 2,
  });
}
