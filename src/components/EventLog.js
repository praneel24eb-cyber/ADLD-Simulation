'use client';

import { useEffect, useRef } from 'react';

const eventIcons = {
    parse: '📋',
    execute: '▶️',
    control: '⚡',
    bus: '🔀',
    load: '📥',
    transfer: '↔️',
    alu: '🔢',
    compute: '💡',
    complete: '✅',
    error: '❌'
};

const eventColors = {
    parse: '#8b949e',
    execute: '#58a6ff',
    control: '#f1fa8c',
    bus: '#bd93f9',
    load: '#00ff88',
    transfer: '#4fc3f7',
    alu: '#ff79c6',
    compute: '#ffb86c',
    complete: '#00ff88',
    error: '#ff6b6b'
};

export default function EventLog({ events, currentStep }) {
    const logRef = useRef(null);
    const bottomRef = useRef(null);

    // Auto-scroll to bottom when new events are added
    useEffect(() => {
        if (bottomRef.current) {
            bottomRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [events]);

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            fractionalSecondDigits: 3
        });
    };

    const groupedEvents = events.reduce((acc, event) => {
        const step = event.step ?? -1;
        if (!acc[step]) acc[step] = [];
        acc[step].push(event);
        return acc;
    }, {});

    return (
        <div className="event-log-container">
            <div className="log-header">
                <h2>
                    <span className="icon">📊</span>
                    Event Log
                </h2>
                <div className="event-count">
                    <span className="count">{events.length}</span>
                    <span className="label">events</span>
                </div>
            </div>

            <div className="log-content" ref={logRef}>
                {events.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">📭</div>
                        <p>No events yet</p>
                        <p className="hint">Write code and click Run or Step to see simulation events</p>
                    </div>
                ) : (
                    <div className="events-list">
                        {events.map((event, index) => (
                            <div
                                key={event.id || index}
                                className={`event-item ${event.type} ${index === events.length - 1 ? 'latest' : ''}`}
                                style={{ '--event-color': eventColors[event.type] || '#8b949e' }}
                            >
                                <div className="event-icon">
                                    {eventIcons[event.type] || '•'}
                                </div>

                                <div className="event-content">
                                    <div className="event-message">{event.message}</div>

                                    {event.details && Object.keys(event.details).length > 0 && (
                                        <div className="event-details">
                                            {event.details.signal && (
                                                <span className="detail-badge signal">
                                                    {event.details.signal} = {event.details.value}
                                                </span>
                                            )}
                                            {event.details.value !== undefined && !event.details.signal && (
                                                <span className="detail-badge value">
                                                    0x{event.details.value.toString(16).toUpperCase().padStart(2, '0')}
                                                </span>
                                            )}
                                            {event.details.operation && (
                                                <span className="detail-badge operation">
                                                    {event.details.operation}
                                                </span>
                                            )}
                                            {event.details.register && (
                                                <span className="detail-badge register">
                                                    {event.details.register}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="event-time">
                                    {formatTime(event.timestamp)}
                                </div>
                            </div>
                        ))}
                        <div ref={bottomRef} />
                    </div>
                )}
            </div>

            <div className="log-footer">
                <div className="legend">
                    <span className="legend-item">
                        <span className="dot" style={{ background: eventColors.control }}></span>
                        Control
                    </span>
                    <span className="legend-item">
                        <span className="dot" style={{ background: eventColors.bus }}></span>
                        Bus
                    </span>
                    <span className="legend-item">
                        <span className="dot" style={{ background: eventColors.alu }}></span>
                        ALU
                    </span>
                    <span className="legend-item">
                        <span className="dot" style={{ background: eventColors.load }}></span>
                        Load
                    </span>
                </div>
            </div>
        </div>
    );
}
