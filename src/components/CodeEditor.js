'use client';

import { useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';

// Define Verilog-like language for register transfers
const defineVerilogLanguage = (monaco) => {
    monaco.languages.register({ id: 'verilog-rtl' });

    monaco.languages.setMonarchTokensProvider('verilog-rtl', {
        keywords: ['ALU', 'MUX', 'BUS'],
        registers: ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'Y', 'Z'],
        operators: ['<-', '+', '-', '&', '|'],

        tokenizer: {
            root: [
                [/\/\/.*$/, 'comment'],
                [/R[0-7]|[YZ]/, 'register'],
                [/<-/, 'operator'],
                [/[+\-&|]/, 'operator'],
                [/0x[0-9a-fA-F]+/, 'number.hex'],
                [/\d+/, 'number'],
                [/[a-zA-Z_]\w*/, {
                    cases: {
                        '@keywords': 'keyword',
                        '@default': 'identifier'
                    }
                }],
            ]
        }
    });

    monaco.editor.defineTheme('verilog-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [
            { token: 'comment', foreground: '6A9955', fontStyle: 'italic' },
            { token: 'register', foreground: '4FC3F7', fontStyle: 'bold' },
            { token: 'operator', foreground: 'FF79C6' },
            { token: 'number', foreground: 'F1FA8C' },
            { token: 'number.hex', foreground: 'FFB86C' },
            { token: 'keyword', foreground: 'BD93F9', fontStyle: 'bold' },
        ],
        colors: {
            'editor.background': '#0d1117',
            'editor.foreground': '#c9d1d9',
            'editor.lineHighlightBackground': '#161b22',
            'editorCursor.foreground': '#58a6ff',
            'editor.selectionBackground': '#264f78',
            'editorLineNumber.foreground': '#484f58',
            'editorLineNumber.activeForeground': '#8b949e',
        }
    });
};

const sampleCode = `// Verilog Register Transfer Simulator
// Load constants and perform operations

// Load values into registers
R1 <- 10
R2 <- 5

// Transfer between registers
R3 <- R1

// ALU Operations
R4 <- R1 + R2    // Add: R4 = 15
R5 <- R1 - R2    // Subtract: R5 = 5
R6 <- R1 & R2    // Bitwise AND
R7 <- R1 | R2    // Bitwise OR

// Use Y register as temporary
Y <- R4
R0 <- Y + 1`;

export default function CodeEditor({ code, onChange, onRun, onStep, onReset, isRunning, currentLine }) {
    const editorRef = useRef(null);
    const monacoRef = useRef(null);
    const decorationsRef = useRef([]);

    const handleEditorMount = (editor, monaco) => {
        editorRef.current = editor;
        monacoRef.current = monaco;
        defineVerilogLanguage(monaco);
        editor.updateOptions({ theme: 'verilog-dark' });
    };

    // Highlight current executing line
    useEffect(() => {
        if (editorRef.current && monacoRef.current && currentLine !== null) {
            const decorations = editorRef.current.deltaDecorations(
                decorationsRef.current,
                [{
                    range: new monacoRef.current.Range(currentLine, 1, currentLine, 1),
                    options: {
                        isWholeLine: true,
                        className: 'executing-line',
                        glyphMarginClassName: 'executing-glyph'
                    }
                }]
            );
            decorationsRef.current = decorations;
        }
    }, [currentLine]);

    const handleLoadSample = () => {
        onChange(sampleCode);
    };

    return (
        <div className="code-editor-container">
            <div className="editor-header">
                <h2>
                    <span className="icon">📝</span>
                    Verilog Code Editor
                </h2>
                <div className="editor-actions">
                    <button onClick={handleLoadSample} className="btn btn-secondary" title="Load sample code">
                        📋 Sample
                    </button>
                    <button onClick={onReset} className="btn btn-secondary" disabled={isRunning}>
                        🔄 Reset
                    </button>
                    <button onClick={onStep} className="btn btn-primary" disabled={isRunning}>
                        ⏭️ Step
                    </button>
                    <button onClick={onRun} className="btn btn-success" disabled={isRunning}>
                        ▶️ Run
                    </button>
                </div>
            </div>

            <div className="editor-wrapper">
                <Editor
                    height="100%"
                    defaultLanguage="verilog-rtl"
                    value={code}
                    onChange={onChange}
                    theme="verilog-dark"
                    onMount={handleEditorMount}
                    options={{
                        fontSize: 14,
                        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                        minimap: { enabled: false },
                        lineNumbers: 'on',
                        glyphMargin: true,
                        folding: false,
                        lineDecorationsWidth: 10,
                        lineNumbersMinChars: 3,
                        renderLineHighlight: 'line',
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        tabSize: 2,
                        wordWrap: 'on',
                        padding: { top: 16, bottom: 16 },
                    }}
                />
            </div>

            <div className="editor-footer">
                <span className="syntax-hint">
                    Syntax: <code>R1 &lt;- R2</code> | <code>R1 &lt;- 10</code> | <code>R1 &lt;- R2 + R3</code>
                </span>
            </div>
        </div>
    );
}
