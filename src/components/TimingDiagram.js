'use client';

export default function TimingDiagram({ phase, events }) {
    const phases = ['FETCH', 'DECODE', 'EXECUTE', 'WRITEBACK'];

    const phaseColors = {
        'FETCH': '#58a6ff',
        'DECODE': '#f1fa8c',
        'EXECUTE': '#ff79c6',
        'WRITEBACK': '#00ff88'
    };

    // Get recent events grouped by instruction
    const recentInstructions = [];
    let currentInstruction = null;

    for (const event of events) {
        if (event.type === 'cycle') {
            currentInstruction = {
                number: event.instructionNumber,
                phases: { FETCH: [], DECODE: [], EXECUTE: [], WRITEBACK: [] }
            };
            recentInstructions.push(currentInstruction);
        } else if (currentInstruction && event.phase) {
            currentInstruction.phases[event.phase].push(event);
        }
    }

    // Keep only last 4 instructions
    const displayInstructions = recentInstructions.slice(-4);

    return (
        <div className="timing-diagram-container">
            <div className="timing-header">
                <h3>
                    <span className="icon">📊</span>
                    Timing Diagram
                </h3>
                <div className="cycle-info">
                    <span>Instruction Cycle: Fetch → Decode → Execute → Write-back</span>
                </div>
            </div>

            <div className="timing-content">
                {/* Phase labels */}
                <div className="phase-row labels">
                    <div className="instruction-label">Instr</div>
                    {phases.map(p => (
                        <div
                            key={p}
                            className={`phase-cell label ${phase === p ? 'active' : ''}`}
                            style={{ borderColor: phaseColors[p] }}
                        >
                            <span style={{ color: phaseColors[p] }}>{p}</span>
                        </div>
                    ))}
                </div>

                {/* Instruction rows */}
                {displayInstructions.length === 0 ? (
                    <div className="empty-timing">
                        <p>Click "Step" or "Run" to see timing</p>
                    </div>
                ) : (
                    displayInstructions.map((instr, idx) => (
                        <div key={idx} className="phase-row instruction">
                            <div className="instruction-label">#{instr.number}</div>
                            {phases.map(p => {
                                const hasEvents = instr.phases[p].length > 0;
                                const isCurrentPhase = phase === p && idx === displayInstructions.length - 1;

                                return (
                                    <div
                                        key={p}
                                        className={`phase-cell ${hasEvents ? 'completed' : ''} ${isCurrentPhase ? 'current' : ''}`}
                                        style={{
                                            background: hasEvents ? `${phaseColors[p]}20` : 'transparent',
                                            borderColor: hasEvents ? phaseColors[p] : '#30363d'
                                        }}
                                    >
                                        {hasEvents && (
                                            <div
                                                className="phase-bar"
                                                style={{ background: phaseColors[p] }}
                                            >
                                                {isCurrentPhase && (
                                                    <div className="pulse-dot" style={{ background: phaseColors[p] }}></div>
                                                )}
                                            </div>
                                        )}
                                        {hasEvents && (
                                            <span className="event-count">{instr.phases[p].length}</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ))
                )}

                {/* Current phase indicator */}
                <div className="current-phase-display">
                    <div className="phase-indicator-large" style={{ background: phaseColors[phase] || '#30363d' }}>
                        {phase || 'IDLE'}
                    </div>
                    <div className="phase-description">
                        {phase === 'FETCH' && 'Fetching instruction from memory into IR'}
                        {phase === 'DECODE' && 'Control unit analyzing instruction'}
                        {phase === 'EXECUTE' && 'ALU performing computation'}
                        {phase === 'WRITEBACK' && 'Storing results to registers'}
                        {(!phase || phase === 'IDLE') && 'Ready for next instruction'}
                    </div>
                </div>
            </div>
        </div>
    );
}
