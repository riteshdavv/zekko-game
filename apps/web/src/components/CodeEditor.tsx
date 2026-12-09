'use client';

import Editor, { loader, type BeforeMount, type OnChange } from '@monaco-editor/react';

loader.config({
  paths: {
    vs: '/monaco/vs',
  },
});

const handleBeforeMount: BeforeMount = (monaco) => {
  monaco.editor.defineTheme('zekko-plum', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'F2EDE8', background: '151019' },
      { token: 'keyword', foreground: 'FF8A86', fontStyle: 'bold' },
      { token: 'keyword.control', foreground: 'FF8A86' },
      { token: 'identifier', foreground: 'F2EDE8' },
      { token: 'type.identifier', foreground: 'E7CBA8' },
      { token: 'entity.name.function', foreground: 'E7CBA8' },
      { token: 'string', foreground: 'D8BFD8' },
      { token: 'number', foreground: 'E7CBA8' },
      { token: 'comment', foreground: 'B8AAB8', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': '#151019',
      'editor.foreground': '#F2EDE8',
      'editor.lineHighlightBackground': '#30233366',
      'editor.selectionBackground': '#413044AA',
      'editorCursor.foreground': '#FF6B67',
      'editorLineNumber.foreground': '#B8AAB880',
      'editorLineNumber.activeForeground': '#E7CBA8',
      'editorGutter.background': '#151019',
      'editorWidget.background': '#302333',
      'editorWidget.border': '#413044',
    },
  });
};

interface CodeEditorProps {
  height?: string;
  value: string;
  onChange?: OnChange;
  readOnly?: boolean;
  language?: 'typescript' | 'python';
}

export function CodeEditor({
  height = '440px',
  value,
  onChange,
  readOnly = false,
  language = 'typescript',
}: CodeEditorProps) {
  return (
    <Editor
      height={height}
      language={language}
      theme="zekko-plum"
      beforeMount={handleBeforeMount}
      value={value}
      onChange={onChange}
      loading={
        <div
          style={{ height }}
          className="flex items-center justify-center bg-[#151019] font-mono text-xs text-[#B8AAB8]"
        >
          Initializing Zekko Editor...
        </div>
      }
      options={{
        minimap: { enabled: false },
        fontSize: 13,
        fontFamily: 'var(--font-jetbrains-mono), JetBrains Mono, monospace',
        scrollBeyondLastLine: false,
        padding: { top: 12 },
        readOnly,
      }}
    />
  );
}
