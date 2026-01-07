'use client';

import { useEffect, useState } from 'react';

export default function CPUDiagram({ state }) {
    const { PC, IR, MAR, MDR, registers, controlSignals, activeComponents = [], dataPath, phase } = state || {};

    const isActive = (component) => activeComponents?.includes(component);

    const formatHex = (val) => {
        if (val === undefined || val === null) return '--';
        if (typeof val === 'object') return val.opcode || '--';
        return `0x${val.toString(16).padStart(2, '0').toUpperCase()}`;
    };

    const phaseColors = {
        'FETCH': '#58a6ff',
        'DECODE': '#f1fa8c',
        'EXECUTE': '#ff79c6',
        'WRITEBACK': '#00ff88',
        'IDLE': '#8b949e'
    };

    return (
        <div className="cpu-diagram-container">
            <div className="diagram-header">
                <h2>
                    <span className="icon">🖥️</span>
                    CPU Architecture
                </h2>
                <div className="phase-indicator" style={{ background: phaseColors[phase] || '#8b949e' }}>
                    {phase || 'IDLE'}
                </div>
            </div>

            <svg viewBox="0 0 700 600" className="cpu-svg">
                <defs>
                    {/* Gradient definitions */}
                    <linearGradient id="busGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#1a1a2e" />
                        <stop offset="50%" stopColor="#16213e" />
                        <stop offset="100%" stopColor="#1a1a2e" />
                    </linearGradient>

                    <filter id="glowFilter" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>

                    <filter id="strongGlow" x="-100%" y="-100%" width="300%" height="300%">
                        <feGaussianBlur stdDeviation="8" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>

                    <marker id="arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                        <polygon points="0 0, 10 3.5, 0 7" fill="#58a6ff" />
                    </marker>

                    <marker id="arrowActive" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                        <polygon points="0 0, 10 3.5, 0 7" fill="#00ff88" />
                    </marker>
                </defs>

                {/* Background */}
                <rect x="0" y="0" width="700" height="600" fill="#0d1117" rx="12" />

                {/* Title */}
                <text x="350" y="30" fill="#8b949e" fontSize="14" textAnchor="middle" fontWeight="600">
                    Basic Processing Unit (BPU)
                </text>

                {/* Main Bus */}
                <g className="main-bus">
                    <rect
                        x="320" y="60" width="60" height="480"
                        fill="url(#busGrad)"
                        stroke={isActive('BUS') ? '#58a6ff' : '#30363d'}
                        strokeWidth="2"
                        rx="4"
                        filter={isActive('BUS') ? 'url(#glowFilter)' : ''}
                    />
                    <text x="350" y="55" fill="#58a6ff" fontSize="10" textAnchor="middle" fontWeight="bold">INTERNAL BUS</text>

                    {dataPath && (
                        <rect x="325" y="65" width="50" height="470" fill="#58a6ff" opacity="0.15" rx="2">
                            <animate attributeName="opacity" values="0.1;0.25;0.1" dur="0.5s" repeatCount="indefinite" />
                        </rect>
                    )}
                </g>

                {/* Program Counter (PC) */}
                <g className="pc-group" transform="translate(50, 80)">
                    <rect
                        width="120" height="60"
                        fill="#161b22"
                        stroke={isActive('PC') ? '#58a6ff' : '#30363d'}
                        strokeWidth="2"
                        rx="8"
                        filter={isActive('PC') ? 'url(#glowFilter)' : ''}
                    />
                    <text x="60" y="22" fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">PC</text>
                    <text x="60" y="38" fill="#8b949e" fontSize="10" textAnchor="middle">Program Counter</text>
                    <text x="60" y="52" fill="#58a6ff" fontSize="12" textAnchor="middle" fontFamily="monospace">
                        {formatHex(PC)}
                    </text>

                    {/* Connection to bus */}
                    <line x1="120" y1="30" x2="270" y2="30" stroke={isActive('PC') ? '#58a6ff' : '#30363d'} strokeWidth="2" />
                </g>

                {/* Memory Address Register (MAR) */}
                <g className="mar-group" transform="translate(50, 170)">
                    <rect
                        width="120" height="60"
                        fill="#161b22"
                        stroke={isActive('MAR') ? '#f1fa8c' : '#30363d'}
                        strokeWidth="2"
                        rx="8"
                        filter={isActive('MAR') ? 'url(#glowFilter)' : ''}
                    />
                    <text x="60" y="22" fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">MAR</text>
                    <text x="60" y="38" fill="#8b949e" fontSize="9" textAnchor="middle">Memory Addr Reg</text>
                    <text x="60" y="52" fill="#f1fa8c" fontSize="12" textAnchor="middle" fontFamily="monospace">
                        {formatHex(MAR)}
                    </text>

                    <line x1="120" y1="30" x2="270" y2="30" stroke={isActive('MAR') ? '#f1fa8c' : '#30363d'} strokeWidth="2" />
                </g>

                {/* Memory Data Register (MDR) */}
                <g className="mdr-group" transform="translate(50, 260)">
                    <rect
                        width="120" height="60"
                        fill="#161b22"
                        stroke={isActive('MDR') ? '#ff79c6' : '#30363d'}
                        strokeWidth="2"
                        rx="8"
                        filter={isActive('MDR') ? 'url(#glowFilter)' : ''}
                    />
                    <text x="60" y="22" fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">MDR</text>
                    <text x="60" y="38" fill="#8b949e" fontSize="9" textAnchor="middle">Memory Data Reg</text>
                    <text x="60" y="52" fill="#ff79c6" fontSize="11" textAnchor="middle" fontFamily="monospace">
                        {MDR?.opcode || '--'}
                    </text>

                    <line x1="120" y1="30" x2="270" y2="30" stroke={isActive('MDR') ? '#ff79c6' : '#30363d'} strokeWidth="2" />
                </g>

                {/* Instruction Register (IR) */}
                <g className="ir-group" transform="translate(50, 350)">
                    <rect
                        width="120" height="70"
                        fill="#161b22"
                        stroke={isActive('IR') ? '#bd93f9' : '#30363d'}
                        strokeWidth="2"
                        rx="8"
                        filter={isActive('IR') ? 'url(#glowFilter)' : ''}
                    />
                    <text x="60" y="20" fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">IR</text>
                    <text x="60" y="34" fill="#8b949e" fontSize="9" textAnchor="middle">Instruction Register</text>
                    <text x="60" y="50" fill="#bd93f9" fontSize="11" textAnchor="middle" fontFamily="monospace">
                        {IR?.opcode || '--'}
                    </text>
                    <text x="60" y="64" fill="#8b949e" fontSize="9" textAnchor="middle" fontFamily="monospace">
                        {IR?.dest || ''} {IR?.src1 || ''} {IR?.src2 || ''}
                    </text>

                    <line x1="120" y1="35" x2="270" y2="35" stroke={isActive('IR') ? '#bd93f9' : '#30363d'} strokeWidth="2" />
                </g>

                {/* Memory Block */}
                <g className="memory-group" transform="translate(50, 450)">
                    <rect
                        width="120" height="80"
                        fill="#161b22"
                        stroke={isActive('MEMORY') ? '#00ff88' : '#30363d'}
                        strokeWidth="2"
                        rx="8"
                        filter={isActive('MEMORY') ? 'url(#glowFilter)' : ''}
                    />
                    <text x="60" y="22" fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">MEMORY</text>
                    <text x="60" y="40" fill="#8b949e" fontSize="9" textAnchor="middle">Instruction Store</text>
                    <rect x="10" y="50" width="100" height="20" fill="#0d1117" rx="4" />
                    <text x="60" y="64" fill="#00ff88" fontSize="9" textAnchor="middle" fontFamily="monospace">
                        6 Instructions
                    </text>
                </g>

                {/* Control Unit */}
                <g className="control-unit" transform="translate(530, 150)">
                    <rect
                        width="140" height="120"
                        fill="#161b22"
                        stroke={isActive('CONTROL_UNIT') ? '#ffb86c' : '#30363d'}
                        strokeWidth="2"
                        rx="8"
                        filter={isActive('CONTROL_UNIT') ? 'url(#glowFilter)' : ''}
                    />
                    <text x="70" y="25" fill="#c9d1d9" fontSize="14" fontWeight="bold" textAnchor="middle">Control Unit</text>
                    <text x="70" y="42" fill="#8b949e" fontSize="9" textAnchor="middle">Orchestrates execution</text>

                    <line x1="0" y1="55" x2="-150" y2="55" stroke={isActive('CONTROL_UNIT') ? '#ffb86c' : '#30363d'} strokeWidth="2" strokeDasharray="5,5" />

                    {/* Control signals display */}
                    <rect x="10" y="55" width="120" height="55" fill="#0d1117" rx="4" />
                    <text x="70" y="72" fill="#ffb86c" fontSize="9" textAnchor="middle" fontFamily="monospace">
                        {controlSignals?.Read ? 'Read=1' : controlSignals?.Write ? 'Write=1' : 'Signals Ready'}
                    </text>
                    <text x="70" y="86" fill="#8b949e" fontSize="8" textAnchor="middle">
                        ALU: {controlSignals?.ALUop || 'NONE'}
                    </text>
                    <text x="70" y="100" fill="#8b949e" fontSize="8" textAnchor="middle">
                        PCinc: {controlSignals?.PCincrement || 0}
                    </text>
                </g>

                {/* ALU */}
                <g className="alu-group" transform="translate(520, 350)">
                    <polygon
                        points="80,0 150,40 150,100 80,140 10,100 10,40"
                        fill="#161b22"
                        stroke={isActive('ALU') ? '#ff79c6' : '#30363d'}
                        strokeWidth="2"
                        filter={isActive('ALU') ? 'url(#glowFilter)' : ''}
                    />
                    <text x="80" y="60" fill="#c9d1d9" fontSize="16" fontWeight="bold" textAnchor="middle">ALU</text>
                    <text x="80" y="80" fill="#ff79c6" fontSize="11" textAnchor="middle">
                        {controlSignals?.ALUop !== 'NONE' ? controlSignals?.ALUop : 'IDLE'}
                    </text>
                    <text x="80" y="95" fill="#8b949e" fontSize="9" textAnchor="middle">
                        Arithmetic Logic
                    </text>

                    {/* Connection to bus */}
                    <line x1="10" y1="70" x2="-140" y2="70" stroke={isActive('ALU') ? '#ff79c6' : '#30363d'} strokeWidth="2" />
                </g>

                {/* General Registers */}
                <g className="registers" transform="translate(520, 500)">
                    <rect
                        width="150" height="80"
                        fill="#161b22"
                        stroke="#30363d"
                        strokeWidth="2"
                        rx="8"
                    />
                    <text x="75" y="20" fill="#c9d1d9" fontSize="12" fontWeight="bold" textAnchor="middle">Register File</text>

                    <g transform="translate(10, 30)">
                        {['R0', 'R1', 'R2', 'R3'].map((reg, i) => (
                            <g key={reg} transform={`translate(${i * 33}, 0)`}>
                                <rect
                                    width="30" height="18"
                                    fill="#0d1117"
                                    stroke={isActive(reg) ? '#4fc3f7' : '#30363d'}
                                    rx="3"
                                    filter={isActive(reg) ? 'url(#glowFilter)' : ''}
                                />
                                <text x="15" y="12" fill="#4fc3f7" fontSize="8" textAnchor="middle" fontFamily="monospace">
                                    {formatHex(registers?.[reg])}
                                </text>
                            </g>
                        ))}
                    </g>
                    <g transform="translate(10, 52)">
                        {['R4', 'R5', 'R6', 'R7'].map((reg, i) => (
                            <g key={reg} transform={`translate(${i * 33}, 0)`}>
                                <rect
                                    width="30" height="18"
                                    fill="#0d1117"
                                    stroke={isActive(reg) ? '#4fc3f7' : '#30363d'}
                                    rx="3"
                                    filter={isActive(reg) ? 'url(#glowFilter)' : ''}
                                />
                                <text x="15" y="12" fill="#4fc3f7" fontSize="8" textAnchor="middle" fontFamily="monospace">
                                    {formatHex(registers?.[reg])}
                                </text>
                            </g>
                        ))}
                    </g>

                    {/* Connection to bus */}
                    <line x1="0" y1="40" x2="-140" y2="40" stroke="#30363d" strokeWidth="2" />
                </g>

                {/* Phase Legend */}
                <g transform="translate(420, 60)">
                    {Object.entries(phaseColors).filter(([p]) => p !== 'IDLE').map(([phaseName, color], i) => (
                        <g key={phaseName} transform={`translate(${i * 65}, 0)`}>
                            <circle cx="8" cy="8" r="6" fill={phase === phaseName ? color : '#30363d'}
                                filter={phase === phaseName ? 'url(#glowFilter)' : ''} />
                            <text x="18" y="12" fill={phase === phaseName ? color : '#8b949e'} fontSize="9">
                                {phaseName.charAt(0)}
                            </text>
                        </g>
                    ))}
                </g>
            </svg>
        </div>
    );
}
