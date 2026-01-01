'use client';

import { useEffect, useState, useCallback } from 'react';
import { useGraphStore } from '@/lib/store';

export function HoverTooltip() {
    const { hoveredNode, data, selectedNode } = useGraphStore();
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [visible, setVisible] = useState(false);

    const updatePosition = useCallback((e: MouseEvent) => {
        setPosition({ x: e.clientX, y: e.clientY });
    }, []);

    useEffect(() => {
        if (hoveredNode) {
            setVisible(true);
            window.addEventListener('mousemove', updatePosition);
        } else {
            setVisible(false);
        }

        return () => {
            window.removeEventListener('mousemove', updatePosition);
        };
    }, [hoveredNode, updatePosition]);

    if (!visible || !hoveredNode) return null;

    const nodeData = hoveredNode;
    const importCount = nodeData.imports?.length || 0;
    const importedByCount = nodeData.importedBy?.length || 0;
    const type = nodeData.type || 'file';

    return (
        <div
            style={{
                position: 'fixed',
                left: position.x + 15,
                top: position.y + 15,
                zIndex: 100,
                pointerEvents: 'none',
            }}
        >
            <div
                style={{
                    background: 'rgba(20, 20, 30, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    padding: '16px',
                    minWidth: '280px',
                    maxWidth: '350px',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
                    animation: 'fadeIn 0.15s ease-out',
                }}
            >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <div
                        style={{
                            width: '10px',
                            height: '10px',
                            borderRadius: '3px',
                            background: nodeData.color || '#64748b',
                        }}
                    />
                    <span
                        style={{
                            fontSize: '11px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#64748b',
                            fontWeight: 600,
                        }}
                    >
                        {nodeData.category || 'file'}
                    </span>
                    <span
                        style={{
                            fontSize: '11px',
                            color: '#64748b',
                            background: 'rgba(255, 255, 255, 0.1)',
                            padding: '2px 6px',
                            borderRadius: '4px',
                        }}
                    >
                        {type}
                    </span>
                </div>

                {/* Name */}
                <h3
                    style={{
                        fontSize: '16px',
                        fontWeight: 600,
                        color: '#ffffff',
                        margin: '0 0 8px 0',
                        wordBreak: 'break-all',
                    }}
                >
                    {nodeData.name}
                </h3>

                {/* Path */}
                <p
                    style={{
                        fontSize: '12px',
                        color: '#94a3b8',
                        margin: '0 0 16px 0',
                        wordBreak: 'break-all',
                        fontFamily: 'monospace',
                    }}
                >
                    {nodeData.path}
                </p>

                {/* Stats */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '12px',
                        padding: '12px',
                        background: 'rgba(0, 0, 0, 0.2)',
                        borderRadius: '8px',
                    }}
                >
                    <div>
                        <div
                            style={{
                                fontSize: '20px',
                                fontWeight: 700,
                                color: '#3b82f6',
                            }}
                        >
                            {importCount}
                        </div>
                        <div
                            style={{
                                fontSize: '11px',
                                color: '#64748b',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px',
                            }}
                        >
                            Imports
                        </div>
                    </div>
                    <div>
                        <div
                            style={{
                                fontSize: '20px',
                                fontWeight: 700,
                                color: '#10b981',
                            }}
                        >
                            {importedByCount}
                        </div>
                        <div
                            style={{
                                fontSize: '11px',
                                color: '#64748b',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px',
                            }}
                        >
                            Imported By
                        </div>
                    </div>
                </div>

                {/* Import Types */}
                {nodeData.imports && nodeData.imports.length > 0 && (
                    <div style={{ marginTop: '12px' }}>
                        <div
                            style={{
                                fontSize: '11px',
                                color: '#64748b',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px',
                                marginBottom: '6px',
                            }}
                        >
                            Recent Imports
                        </div>
                        <div
                            style={{
                                fontSize: '11px',
                                color: '#94a3b8',
                                maxHeight: '60px',
                                overflow: 'hidden',
                                wordBreak: 'break-all',
                            }}
                        >
                            {nodeData.imports.slice(0, 3).map((imp, i) => (
                                <div key={i} style={{ marginBottom: '2px' }}>
                                    {imp.split('/').pop()}
                                </div>
                            ))}
                            {nodeData.imports.length > 3 && (
                                <div style={{ color: '#64748b' }}>
                                    +{nodeData.imports.length - 3} more
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Selection indicator */}
                {selectedNode?.id === nodeData.id && (
                    <div
                        style={{
                            marginTop: '12px',
                            padding: '8px 12px',
                            background: 'rgba(59, 130, 246, 0.2)',
                            borderRadius: '6px',
                            fontSize: '12px',
                            color: '#3b82f6',
                            textAlign: 'center',
                        }}
                    >
                        ✓ Selected - Press ESC to deselect
                    </div>
                )}
            </div>
        </div>
    );
}
