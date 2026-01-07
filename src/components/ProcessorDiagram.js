'use client';

import { useEffect, useRef, useState } from 'react';

export default function ProcessorDiagram({ registers, bus, controlSignals, activeTransfer }) {
    const svgRef = useRef(null);
    const [animatingPath, setAnimatingPath] = useState(null);

    // Register positions
    const registerPositions = {
        R0: { x: 60, y: 80 },
        R1: { x: 60, y: 140 },
        R2: { x: 60, y: 200 },
        R3: { x: 60, y: 260 },
        R4: { x: 60, y: 320 },
        R5: { x: 60, y: 380 },
        R6: { x: 60, y: 440 },
        R7: { x: 60, y: 500 },
    };

    const specialRegisters = {
        Y: { x: 360, y: 200 },
        Z: { x: 360, y: 400 },
    };

    useEffect(() => {
        if (activeTransfer) {
            setAnimatingPath(activeTransfer);
            const timer = setTimeout(() => setAnimatingPath(null), 1000);
            return () => clearTimeout(timer);
        }
    }, [activeTransfer]);

    const isSignalActive = (signal) => {
        return controlSignals && controlSignals[signal] === 1;
    };

    const getRegisterColor = (regName) => {
        const inSignal = `${regName}in`;
        const outSignal = `${regName}out`;
        if (isSignalActive(inSignal)) return '#00ff88';
        if (isSignalActive(outSignal)) return '#ff6b6b';
        return '#4fc3f7';
    };

    const formatValue = (val) => {
        if (val === undefined || val === null) return '0x00';
        return `0x${val.toString(16).padStart(2, '0').toUpperCase()}`;
    };

    return (
        <div className="processor-diagram-container">
            <div className="diagram-header">
                <h2>
                    <span className="icon">🔧</span>
                    Processor Architecture
                </h2>
                <div className="bus-value">
                    <span className="label">Bus:</span>
                    <span className="value">{formatValue(bus)}</span>
                </div>
            </div>

            <svg
                ref={svgRef}
                viewBox="0 0 500 580"
                className="processor-svg"
            >
                <defs>
                    {/* Gradient for bus */}
                    <linearGradient id="busGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#1a1a2e" />
                        <stop offset="50%" stopColor="#16213e" />
                        <stop offset="100%" stopColor="#1a1a2e" />
                    </linearGradient>

                    {/* Glow filter */}
                    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>

                    {/* Active glow filter */}
                    <filter id="activeGlow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="6" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>

                    {/* Animated pulse */}
                    <radialGradient id="pulseGradient">
                        <stop offset="0%" stopColor="#00ff88">
                            <animate attributeName="stop-color" values="#00ff88;#00ffff;#00ff88" dur="1s" repeatCount="indefinite" />
                        </stop>
                        <stop offset="100%" stopColor="transparent" />
                    </radialGradient>

                    {/* Arrow marker */}
                    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                        <polygon points="0 0, 10 3.5, 0 7" fill="#58a6ff" />
                    </marker>
                </defs>

                {/* Background */}
                <rect x="0" y="0" width="500" height="580" fill="#0d1117" rx="12" />

                {/* Internal Processor Bus */}
                <g className="bus-group">
                    <rect
                        x="130" y="40"
                        width="20" height="520"
                        fill="url(#busGradient)"
                        stroke="#30363d"
                        strokeWidth="2"
                        rx="4"
                    />
                    <text x="140" y="25" fill="#8b949e" fontSize="10" textAnchor="middle">BUS</text>

                    {/* Bus activity indicator */}
                    {bus !== 0 && (
                        <rect
                            x="132" y="45"
                            width="16" height="510"
                            fill="#58a6ff"
                            opacity="0.2"
                            rx="2"
                        >
                            <animate attributeName="opacity" values="0.2;0.4;0.2" dur="1s" repeatCount="indefinite" />
                        </rect>
                    )}
                </g>

                {/* General Purpose Registers R0-R7 */}
                {Object.entries(registerPositions).map(([name, pos]) => {
                    const value = registers ? registers[name] : 0;
                    const isActive = isSignalActive(`${name}in`) || isSignalActive(`${name}out`);

                    return (
                        <g key={name} className={`register-group ${isActive ? 'active' : ''}`}>
                            {/* Connection to bus */}
                            <line
                                x1={pos.x + 50} y1={pos.y + 15}
                                x2="130" y2={pos.y + 15}
                                stroke={isActive ? '#58a6ff' : '#30363d'}
                                strokeWidth="2"
                                filter={isActive ? 'url(#activeGlow)' : ''}
                            />

                            {/* Input gate (triangle) */}
                            <polygon
                                points={`115,${pos.y + 10} 115,${pos.y + 20} 125,${pos.y + 15}`}
                                fill={isSignalActive(`${name}in`) ? '#00ff88' : '#30363d'}
                                filter={isSignalActive(`${name}in`) ? 'url(#activeGlow)' : ''}
                            />

                            {/* Output gate (triangle) */}
                            <polygon
                                points={`105,${pos.y + 5} 105,${pos.y + 25} 95,${pos.y + 15}`}
                                fill={isSignalActive(`${name}out`) ? '#ff6b6b' : '#30363d'}
                                filter={isSignalActive(`${name}out`) ? 'url(#activeGlow)' : ''}
                            />

                            {/* Register box */}
                            <rect
                                x={pos.x} y={pos.y}
                                width="50" height="30"
                                fill="#161b22"
                                stroke={getRegisterColor(name)}
                                strokeWidth="2"
                                rx="6"
                                filter={isActive ? 'url(#glow)' : ''}
                            />

                            {/* Register name */}
                            <text
                                x={pos.x + 25} y={pos.y + 13}
                                fill="#c9d1d9"
                                fontSize="11"
                                fontWeight="bold"
                                textAnchor="middle"
                            >
                                {name}
                            </text>

                            {/* Register value */}
                            <text
                                x={pos.x + 25} y={pos.y + 25}
                                fill="#8b949e"
                                fontSize="9"
                                textAnchor="middle"
                                fontFamily="monospace"
                            >
                                {formatValue(value)}
                            </text>
                        </g>
                    );
                })}

                {/* MUX */}
                <g className="mux-group">
                    <polygon
                        points="200,250 250,230 250,310 200,290"
                        fill="#161b22"
                        stroke={controlSignals?.MUXSelect ? '#bd93f9' : '#30363d'}
                        strokeWidth="2"
                        filter={controlSignals?.MUXSelect ? 'url(#glow)' : ''}
                    />
                    <text x="220" y="275" fill="#c9d1d9" fontSize="12" textAnchor="middle">MUX</text>

                    {/* Constant input */}
                    <line x1="200" y1="250" x2="170" y2="250" stroke="#30363d" strokeWidth="2" />
                    <text x="160" y="253" fill="#8b949e" fontSize="10" textAnchor="end">Const</text>

                    {/* Bus input */}
                    <line x1="200" y1="290" x2="150" y2="290" stroke="#30363d" strokeWidth="2" />

                    {/* Select signal */}
                    <line x1="225" y1="310" x2="225" y2="330" stroke="#30363d" strokeWidth="2" />
                    <text x="225" y="345" fill="#8b949e" fontSize="9" textAnchor="middle">Select</text>
                </g>

                {/* ALU */}
                <g className="alu-group">
                    <polygon
                        points="270,350 330,350 350,400 330,450 270,450 250,400"
                        fill="#161b22"
                        stroke={controlSignals?.ALUOp !== 'NONE' ? '#ff79c6' : '#30363d'}
                        strokeWidth="2"
                        filter={controlSignals?.ALUOp !== 'NONE' ? 'url(#glow)' : ''}
                    />
                    <text x="300" y="395" fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">ALU</text>
                    <text x="300" y="415" fill="#bd93f9" fontSize="10" textAnchor="middle">
                        {controlSignals?.ALUOp || 'IDLE'}
                    </text>

                    {/* A input */}
                    <line x1="280" y1="350" x2="280" y2="320" stroke="#30363d" strokeWidth="2" />
                    <text x="280" y="310" fill="#8b949e" fontSize="10" textAnchor="middle">A</text>

                    {/* B input */}
                    <line x1="250" y1="400" x2="220" y2="400" stroke="#30363d" strokeWidth="2" />
                    <text x="210" y="403" fill="#8b949e" fontSize="10" textAnchor="end">B</text>

                    {/* Output */}
                    <line x1="300" y1="450" x2="300" y2="480" stroke="#30363d" strokeWidth="2" markerEnd="url(#arrowhead)" />
                </g>

                {/* Y Register */}
                <g className="register-group">
                    <rect
                        x={specialRegisters.Y.x} y={specialRegisters.Y.y}
                        width="60" height="40"
                        fill="#161b22"
                        stroke={isSignalActive('Yin') || isSignalActive('Yout') ? '#f1fa8c' : '#30363d'}
                        strokeWidth="2"
                        rx="6"
                        filter={isSignalActive('Yin') ? 'url(#glow)' : ''}
                    />
                    <text x={specialRegisters.Y.x + 30} y={specialRegisters.Y.y + 18} fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">Y</text>
                    <text x={specialRegisters.Y.x + 30} y={specialRegisters.Y.y + 32} fill="#8b949e" fontSize="10" textAnchor="middle" fontFamily="monospace">
                        {formatValue(registers?.Y)}
                    </text>

                    {/* Connection from MUX to Y */}
                    <line x1="250" y1="270" x2={specialRegisters.Y.x} y2="220" stroke="#30363d" strokeWidth="2" />

                    {/* Connection from Y to ALU */}
                    <line x1={specialRegisters.Y.x + 30} y1={specialRegisters.Y.y + 40} x2="280" y2="320" stroke="#30363d" strokeWidth="2" />
                </g>

                {/* Z Register */}
                <g className="register-group">
                    <rect
                        x={specialRegisters.Z.x} y={specialRegisters.Z.y}
                        width="60" height="40"
                        fill="#161b22"
                        stroke={isSignalActive('Zin') || isSignalActive('Zout') ? '#ff79c6' : '#30363d'}
                        strokeWidth="2"
                        rx="6"
                        filter={isSignalActive('Zout') ? 'url(#glow)' : ''}
                    />
                    <text x={specialRegisters.Z.x + 30} y={specialRegisters.Z.y + 18} fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">Z</text>
                    <text x={specialRegisters.Z.x + 30} y={specialRegisters.Z.y + 32} fill="#8b949e" fontSize="10" textAnchor="middle" fontFamily="monospace">
                        {formatValue(registers?.Z)}
                    </text>

                    {/* Connection from ALU to Z */}
                    <line x1="300" y1="480" x2={specialRegisters.Z.x + 30} y2={specialRegisters.Z.y} stroke="#30363d" strokeWidth="2" />

                    {/* Connection from Z to bus */}
                    <line x1={specialRegisters.Z.x} y1={specialRegisters.Z.y + 20} x2="150" y2="420" stroke="#30363d" strokeWidth="2" />
                </g>

                {/* Title */}
                <text x="400" y="30" fill="#58a6ff" fontSize="11" fontWeight="bold" textAnchor="middle">
                    Internal Processor Bus
                </text>

                {/* Legend */}
                <g transform="translate(380, 500)">
                    <rect x="0" y="0" width="100" height="70" fill="#161b22" rx="6" stroke="#30363d" />
                    <text x="50" y="15" fill="#8b949e" fontSize="9" textAnchor="middle">Legend</text>

                    <circle cx="15" cy="30" r="5" fill="#00ff88" />
                    <text x="25" y="33" fill="#8b949e" fontSize="8">Input Active</text>

                    <circle cx="15" cy="45" r="5" fill="#ff6b6b" />
                    <text x="25" y="48" fill="#8b949e" fontSize="8">Output Active</text>

                    <circle cx="15" cy="60" r="5" fill="#ff79c6" />
                    <text x="25" y="63" fill="#8b949e" fontSize="8">ALU Active</text>
                </g>

                {/* Animated data pulse */}
                {animatingPath && (
                    <circle r="6" fill="url(#pulseGradient)" filter="url(#activeGlow)">
                        <animateMotion dur="0.5s" repeatCount="1">
                            <mpath href="#dataPath" />
                        </animateMotion>
                    </circle>
                )}
            </svg>
        </div>
    );
}
