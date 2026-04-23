import { useEffect, useRef, useState } from "react";
import * as monaco from "monaco-editor";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";

type MonacoLanguage = "javascript" | "typescript" | "python" | "json" | "shell" | "plaintext";

interface MonacoPaneProps {
  language: MonacoLanguage;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  value: string;
}

const globalScope = globalThis as typeof globalThis & {
  MonacoEnvironment?: {
    getWorker: (_moduleId: string, label: string) => Worker;
  };
};

if (!globalScope.MonacoEnvironment) {
  globalScope.MonacoEnvironment = {
    getWorker(_moduleId: string, label: string) {
      if (label === "json") {
        return new jsonWorker();
      }

      if (label === "typescript" || label === "javascript") {
        return new tsWorker();
      }

      return new editorWorker();
    }
  };
}

let themeConfigured = false;

const ensureTheme = (instance: typeof monaco) => {
  if (themeConfigured) {
    return;
  }

  instance.editor.defineTheme("codeEditorWorkbench", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#0f172a",
      "editor.foreground": "#e2e8f0",
      "editorLineNumber.foreground": "#64748b",
      "editorLineNumber.activeForeground": "#cbd5e1",
      "editorCursor.foreground": "#f8fafc",
      "editor.selectionBackground": "#1d4ed833",
      "editor.lineHighlightBackground": "#1e293b",
      "editor.inactiveSelectionBackground": "#33415566"
    }
  });

  themeConfigured = true;
};

export default function MonacoPane({
  language,
  onChange,
  readOnly = false,
  value
}: MonacoPaneProps) {
  const [usePlainFallback, setUsePlainFallback] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const modelRef = useRef<monaco.editor.ITextModel | null>(null);
  const changeRef = useRef<monaco.IDisposable | null>(null);
  const onChangeRef = useRef(onChange);
  const propsRef = useRef({ language, readOnly, value });

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    propsRef.current = { language, readOnly, value };
  }, [language, readOnly, value]);

  useEffect(() => {
    if (usePlainFallback) {
      return;
    }

    if (!containerRef.current) {
      return;
    }

    let fallbackTimer: number | undefined;

    try {
      ensureTheme(monaco);

      const { language: initialLanguage, readOnly: initialReadOnly, value: initialValue } =
        propsRef.current;
      const model = monaco.editor.createModel(initialValue, initialLanguage);

      modelRef.current = model;
      editorRef.current = monaco.editor.create(containerRef.current, {
        automaticLayout: true,
        fontFamily: "JetBrains Mono, SFMono-Regular, Consolas, Liberation Mono, monospace",
        fontLigatures: true,
        fontSize: 14,
        lineHeight: 24,
        lineNumbersMinChars: 3,
        minimap: { enabled: false },
        model,
        padding: {
          bottom: 18,
          top: 18
        },
        readOnly: initialReadOnly,
        roundedSelection: false,
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        tabSize: 2,
        theme: "codeEditorWorkbench",
        wordWrap: "on"
      });

      if (!initialReadOnly) {
        changeRef.current = editorRef.current.onDidChangeModelContent(() => {
          onChangeRef.current?.(editorRef.current?.getValue() ?? "");
        });

        editorRef.current.focus();
      }
    } catch {
      fallbackTimer = window.setTimeout(() => {
        setUsePlainFallback(true);
      }, 0);
    }

    return () => {
      if (fallbackTimer !== undefined) {
        window.clearTimeout(fallbackTimer);
      }

      changeRef.current?.dispose();
      editorRef.current?.dispose();
      modelRef.current?.dispose();
      changeRef.current = null;
      editorRef.current = null;
      modelRef.current = null;
    };
  }, [usePlainFallback]);

  useEffect(() => {
    if (usePlainFallback) {
      return;
    }

    const model = modelRef.current;

    if (!model) {
      return;
    }

    if (model.getLanguageId() !== language) {
      monaco.editor.setModelLanguage(model, language);
    }

    if (model.getValue() !== value) {
      model.setValue(value);
    }
  }, [language, usePlainFallback, value]);

  useEffect(() => {
    if (usePlainFallback) {
      return;
    }

    editorRef.current?.updateOptions({ readOnly });
  }, [readOnly, usePlainFallback]);

  if (usePlainFallback) {
    if (readOnly) {
      return <pre style={fallbackOutputStyles}>{value}</pre>;
    }

    return (
      <textarea
        spellCheck={false}
        style={fallbackEditorStyles}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
      />
    );
  }

  return <div ref={containerRef} style={containerStyles} />;
}

const containerStyles = {
  height: "100%",
  width: "100%"
} as const;

const fallbackBaseStyles = {
  border: "none",
  boxSizing: "border-box",
  fontFamily: "JetBrains Mono, SFMono-Regular, Consolas, Liberation Mono, monospace",
  fontSize: "14px",
  height: "100%",
  lineHeight: 1.7,
  outline: "none",
  padding: "18px",
  width: "100%"
} as const;

const fallbackEditorStyles = {
  ...fallbackBaseStyles,
  background: "#0f172a",
  color: "#e2e8f0",
  resize: "none"
} as const;

const fallbackOutputStyles = {
  ...fallbackBaseStyles,
  background: "#f8fafc",
  color: "#0f172a",
  margin: 0,
  overflow: "auto",
  whiteSpace: "pre-wrap"
} as const;
