'use client';

import { useState, useEffect } from 'react';
import { Scene } from '@/components/Scene';
import { Controls, InfoPanel, Legend, ControlsHelp, ZoomIndicator } from '@/components/Controls';
import { useGraphStore } from '@/lib/store';

export default function Home() {
    const { setSearchQuery, data } = useGraphStore();
    const [searchValue, setSearchValue] = useState('');

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchValue(value);
        setSearchQuery(value);
    };

    return (
        <>
            {/* 3D Scene */}
            <Scene />

            {/* UI Overlays */}
            <Controls />

            {/* Search */}
            <div className="search-box">
                <input
                    type="text"
                    className="search-input"
                    placeholder="Search files, directories..."
                    value={searchValue}
                    onChange={handleSearchChange}
                />
            </div>

            {/* Zoom Indicator */}
            <ZoomIndicator />

            {/* Info Panel */}
            <InfoPanel />

            {/* Legend */}
            <Legend />

            {/* Controls Help */}
            <ControlsHelp />

            {/* Data Info Footer */}
            {data && (
                <div
                    style={{
                        position: 'fixed',
                        bottom: '24px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'rgba(20, 20, 30, 0.8)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '8px',
                        padding: '8px 16px',
                        fontSize: '12px',
                        color: '#64748b',
                        zIndex: 10,
                    }}
                >
                    Data generated: {new Date(data.metadata.generatedAt).toLocaleDateString()}
                </div>
            )}

            <style jsx global>{`
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(5px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `}</style>
        </>
    );
}
