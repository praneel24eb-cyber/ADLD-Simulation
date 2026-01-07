'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import InstructionCycleSimulator from '@/lib/instructionCycleSimulator';
import CPUDiagram from '@/components/CPUDiagram';
import TimingDiagram from '@/components/TimingDiagram';
import EventLog from '@/components/EventLog';

export default function InstructionCyclePage() {
    const [isRunning, setIsRunning] = useState(false);
    const [simulatorState, setSimulatorState] = useState({
        phase: 'IDLE',
        events: [],
        registers: { R0: 0, R1: 0, R2: 0, R3: 0, R4: 0, R5: 0, R6: 0, R7: 0 },
        PC: 0,
        IR: null,
        MAR: 0,
        MDR: null,
        controlSignals: {},
        activeComponents: [],
        dataPath: null,
        isHalted: false,
        instructionCount: 0,
        memory: {}
    });
    const simulatorRef = useRef(null);
    const runIntervalRef = useRef(null);

    useEffect(() => {
        simulatorRef.current = new InstructionCycleSimulator();
        setSimulatorState(simulatorRef.current.getState());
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
        simulatorRef.current = new InstructionCycleSimulator();
        setSimulatorState(simulatorRef.current.getState());
    }, []);

    const handleStep = useCallback(async () => {
        if (!simulatorRef.current || simulatorRef.current.isHalted) return;

        await simulatorRef.current.step();
        updateState();
    }, [updateState]);

    const handleRun = useCallback(async () => {
        if (!simulatorRef.current || simulatorRef.current.isHalted) {
            handleReset();
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        setIsRunning(true);

        const runStep = async () => {
            if (!simulatorRef.current || simulatorRef.current.isHalted) {
                setIsRunning(false);
                return;
            }

            await simulatorRef.current.step();
            updateState();

            if (!simulatorRef.current.isHalted) {
                runIntervalRef.current = setTimeout(runStep, 600);
            } else {
                setIsRunning(false);
            }
        };

        runStep();
    }, [handleReset, updateState]);

    const handleStop = useCallback(() => {
        if (runIntervalRef.current) {
            clearTimeout(runIntervalRef.current);
            runIntervalRef.current = null;
        }
        setIsRunning(false);
    }, []);

    return (
        <main className="app-container instruction-cycle-page">
            <header className="app-header">
                <div className="header-left">
                    <Link href="/" className="back-link">
                        ← Register Transfer
                    </Link>
                </div>
                <div className="logo">
                    <span className="logo-icon">🔄</span>
                    <h1>Instruction Execution Cycle</h1>
                </div>
                <p className="tagline">Fetch → Decode → Execute → Write-back</p>
            </header>

            {/* Info Panel */}
            <div className="info-panel">
                <div className="info-card">
                    <h3>📘 What is the Instruction Cycle?</h3>
                    <p>
                        Every instruction progresses through <strong>four phases</strong>:
                    </p>
                    <div className="phase-list">
                        <span className="phase-tag fetch">FETCH</span>
                        <span>PC → MAR, Memory → MDR → IR</span>
                    </div>
                    <div className="phase-list">
                        <span className="phase-tag decode">DECODE</span>
                        <span>Control Unit analyzes opcode</span>
                    </div>
                    <div className="phase-list">
                        <span className="phase-tag execute">EXECUTE</span>
                        <span>ALU performs computation</span>
                    </div>
                    <div className="phase-list">
                        <span className="phase-tag writeback">WRITEBACK</span>
                        <span>Results stored to registers</span>
                    </div>
                </div>

                <div className="controls-card">
                    <h3>🎮 Controls</h3>
                    <div className="control-buttons">
                        <button onClick={handleReset} className="btn btn-secondary" disabled={isRunning}>
                            🔄 Reset
                        </button>
                        <button onClick={handleStep} className="btn btn-primary" disabled={isRunning || simulatorState.isHalted}>
                            ⏭️ Step
                        </button>
                        {isRunning ? (
                            <button onClick={handleStop} className="btn btn-danger">
                                ⏸️ Stop
                            </button>
                        ) : (
                            <button onClick={handleRun} className="btn btn-success" disabled={simulatorState.isHalted}>
                                ▶️ Run
                            </button>
                        )}
                    </div>
                    <div className="status-display">
                        <span className="label">Status:</span>
                        <span className={`status ${simulatorState.isHalted ? 'halted' : 'running'}`}>
                            {simulatorState.isHalted ? '⏹️ HALTED' : `📍 Instruction #${simulatorState.instructionCount}`}
                        </span>
                    </div>
                </div>

                <div className="memory-card">
                    <h3>💾 Program Memory</h3>
                    <div className="memory-list">
                        {Object.entries(simulatorState.memory).slice(0, 6).map(([addr, instr]) => (
                            <div
                                key={addr}
                                className={`memory-item ${parseInt(addr) === simulatorState.MAR ? 'active' : ''}`}
                            >
                                <span className="addr">0x{parseInt(addr).toString(16).padStart(2, '0')}</span>
                                <span className="instr">{instr.opcode} {instr.dest || instr.src || ''}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="main-content">
                <div className="panel diagram-panel">
                    <CPUDiagram state={simulatorState} />
                </div>

                <div className="side-panels">
                    <div className="panel timing-panel">
                        <TimingDiagram
                            phase={simulatorState.phase}
                            events={simulatorState.events}
                        />
                    </div>

                    <div className="panel log-panel">
                        <EventLog
                            events={simulatorState.events}
                            currentStep={simulatorState.instructionCount}
                        />
                    </div>
                </div>
            </div>

            <footer className="app-footer">
                <p>Simulating the instruction execution cycle of a Basic Processing Unit (BPU)</p>
            </footer>
        </main>
    );
}
