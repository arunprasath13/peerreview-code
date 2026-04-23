import type { CSSProperties } from "react";
import ReactDiffViewer, { DiffMethod } from "react-diff-viewer-continued";

interface DiffViewProps {
  baseCode?: string;
  currentCode: string;
  onLineSelect?: (lineNumber: number) => void;
}

const formatCode = (value?: string) => value ?? "";

export default function DiffView({ baseCode, currentCode, onLineSelect }: DiffViewProps) {
  const handleLineNumberClick = (lineId: string) => {
    const match = /^R-(\d+)$/.exec(lineId);

    if (!match) {
      return;
    }

    const lineNumber = Number(match[1]);

    if (!Number.isNaN(lineNumber)) {
      onLineSelect?.(lineNumber);
    }
  };

  return (
    <div style={styles.wrapper}>
      <ReactDiffViewer
        oldValue={formatCode(baseCode)}
        newValue={formatCode(currentCode)}
        splitView
        showDiffOnly={false}
        disableWordDiff={false}
        compareMethod={DiffMethod.LINES}
        useDarkTheme={false}
        leftTitle="Base"
        rightTitle="Current"
        onLineNumberClick={handleLineNumberClick}
        hideSummary
        styles={viewerStyles}
      />
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  wrapper: {
    borderRadius: "16px",
    overflow: "hidden",
    border: "1px solid var(--border)",
    boxShadow: "var(--shadow-md)",
    background: "var(--surface-strong)"
  }
};

const viewerStyles = {
  variables: {
    light: {
      diffViewerBackground: "#ffffff",
      diffViewerColor: "var(--text-strong)",
      diffViewerTitleBackground: "#f8fafc",
      diffViewerTitleColor: "var(--text-strong)",
      diffViewerTitleBorderColor: "var(--border)",
      gutterBackground: "#f8fafc",
      gutterBackgroundDark: "#f1f5f9",
      gutterColor: "var(--text-soft)",
      addedBackground: "rgba(21, 128, 61, 0.09)",
      removedBackground: "rgba(185, 28, 28, 0.09)",
      changedBackground: "rgba(15, 118, 110, 0.08)",
      highlightBackground: "rgba(15, 118, 110, 0.12)",
      highlightGutterBackground: "rgba(15, 118, 110, 0.16)",
      wordAddedBackground: "rgba(21, 128, 61, 0.18)",
      wordRemovedBackground: "rgba(185, 28, 28, 0.18)"
    }
  },
  diffContainer: {
    fontFamily: "var(--mono)",
    fontSize: "0.92rem"
  },
  lineNumber: {
    color: "var(--text-soft)"
  },
  contentText: {
    color: "var(--text-strong)"
  }
};
