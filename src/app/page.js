'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import VerilogSimulator from '@/lib/verilogSimulator';
import ProcessorDiagram from '@/components/ProcessorDiagram';
import EventLog from '@/components/EventLog';

// Dynamically import Monaco Editor to avoid SSR issues
const CodeEditor = dynamic(() => import('@/components/CodeEditor'), {
  ssr: false,
  loading: () => (
    <div className="editor-loading">
      <div className="loading-spinner"></div>
      <p>Loading Editor...</p>
    </div>
  )
});

const initialCode = `// Verilog Register Transfer Simulator
// Try these examples:

// Load a value into R1
R1 <- 10

// Load another value into R2
R2 <- 5

// Transfer R1 to R3
R3 <- R1

// Add R1 and R2, store in R4
R4 <- R1 + R2
`;

export default function Home() {
  const [code, setCode] = useState(initialCode);
  const [isRunning, setIsRunning] = useState(false);
  const [simulatorState, setSimulatorState] = useState({
    registers: { R0: 0, R1: 0, R2: 0, R3: 0, R4: 0, R5: 0, R6: 0, R7: 0, Y: 0, Z: 0 },
    bus: 0,
    controlSignals: {},
    events: [],
    currentInstructionIndex: 0
  });
  const [currentLine, setCurrentLine] = useState(null);
  const simulatorRef = useRef(null);
  const runIntervalRef = useRef(null);

  useEffect(() => {
    simulatorRef.current = new VerilogSimulator();
  }, []);

  const updateState = useCallback(() => {
    if (simulatorRef.current) {
      setSimulatorState(simulatorRef.current.getState());
    }
  }, []);

  const handleReset = useCallback(() => {
    if (runIntervalRef.current) {
      clearInterval(runIntervalRef.current);
      runIntervalRef.current = null;
    }
    setIsRunning(false);
    simulatorRef.current = new VerilogSimulator();
    setSimulatorState({
      registers: { R0: 0, R1: 0, R2: 0, R3: 0, R4: 0, R5: 0, R6: 0, R7: 0, Y: 0, Z: 0 },
      bus: 0,
      controlSignals: {},
      events: [],
      currentInstructionIndex: 0
    });
    setCurrentLine(null);
  }, []);

  const handleStep = useCallback(async () => {
    if (!simulatorRef.current) return;

    // Parse code if not already parsed
    if (simulatorRef.current.instructions.length === 0) {
      simulatorRef.current.parseCode(code);
      updateState();
    }

    const result = await simulatorRef.current.step();

    if (result.currentInstruction) {
      setCurrentLine(result.currentInstruction.lineNumber);
    }

    updateState();

    if (result.done) {
      setIsRunning(false);
      setCurrentLine(null);
    }
  }, [code, updateState]);

  const handleRun = useCallback(async () => {
    if (!simulatorRef.current) return;

    // Reset if already completed
    if (simulatorRef.current.currentInstructionIndex >= simulatorRef.current.instructions.length &&
      simulatorRef.current.instructions.length > 0) {
      handleReset();
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // Parse code
    simulatorRef.current.parseCode(code);
    updateState();
    setIsRunning(true);

    // Run with delay between steps for visualization
    const runStep = async () => {
      if (!simulatorRef.current ||
        simulatorRef.current.currentInstructionIndex >= simulatorRef.current.instructions.length) {
        setIsRunning(false);
        setCurrentLine(null);
        return;
      }

      const result = await simulatorRef.current.step();

      if (result.currentInstruction) {
        setCurrentLine(result.currentInstruction.lineNumber);
      }

      updateState();

      if (!result.done) {
        runIntervalRef.current = setTimeout(runStep, 800);
      } else {
        setIsRunning(false);
        setCurrentLine(null);
      }
    };

    runStep();
  }, [code, handleReset, updateState]);

  return (
    <main className="app-container">
      <header className="app-header">
        <div className="logo">
          <span className="logo-icon">⚡</span>
          <h1>Verilog RTL Simulator</h1>
        </div>
        <nav className="nav-links">
          <Link href="/instruction-cycle" className="nav-link">
            🔄 Instruction Cycle →
          </Link>
        </nav>
        <p className="tagline">Interactive Register Transfer Level Visualization</p>
      </header>

      <div className="main-content">
        <div className="panel code-panel">
          <CodeEditor
            code={code}
            onChange={setCode}
            onRun={handleRun}
            onStep={handleStep}
            onReset={handleReset}
            isRunning={isRunning}
            currentLine={currentLine}
          />
        </div>

        <div className="panel diagram-panel">
          <ProcessorDiagram
            registers={simulatorState.registers}
            bus={simulatorState.bus}
            controlSignals={simulatorState.controlSignals}
          />
        </div>

        <div className="panel log-panel">
          <EventLog
            events={simulatorState.events}
            currentStep={simulatorState.currentInstructionIndex}
          />
        </div>
      </div>

      <footer className="app-footer">
        <p>Built for understanding processor register transfers and data flow</p>
      </footer>
    </main>
  );
}
