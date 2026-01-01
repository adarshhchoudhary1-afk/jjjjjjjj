'use client';

import { useGraphStore } from '@/lib/store';

export function Controls() {
    const { data, zoomLevel, setZoomLevel } = useGraphStore();

    const handleZoomChange = (level: number) => {
        setZoomLevel(level);
    };

    const getZoomDescription = () => {
        if (zoomLevel > 100) return 'Overview - Packages';
        if (zoomLevel > 40) return 'Directories';
        return 'Files';
    };

    return (
        <div className="header">
            <h1>Codebase Dependency Graph</h1>
            <div className="header-controls">
                <button
                    className="btn"
                    onClick={() => handleZoomChange(0)}
                    title="Zoom to Files"
                >
                    Files
                </button>
                <button
                    className="btn btn-secondary"
                    onClick={() => handleZoomChange(50)}
                    title="Zoom to Directories"
                >
                    Directories
                </button>
                <button
                    className="btn btn-secondary"
                    onClick={() => handleZoomChange(150)}
                    title="Zoom to Packages"
                >
                    Overview
                </button>
            </div>
        </div>
    );
}

export function InfoPanel() {
    const { data } = useGraphStore();

    if (!data) return null;

    return (
        <div className="info-panel">
            <h3>Statistics</h3>
            <div className="stat">
                <span>Total Files</span>
                <span className="stat-value">{data.stats.totalFiles}</span>
            </div>
            <div className="stat">
                <span>Dependencies</span>
                <span className="stat-value">{data.stats.totalEdges}</span>
            </div>
            <div className="stat">
                <span>Packages</span>
                <span className="stat-value">{data.topLevelDirs.length}</span>
            </div>
        </div>
    );
}

export function Legend() {
    const { data } = useGraphStore();

    if (!data) return null;

    const categories = Object.entries(data.stats.categories);

    return (
        <div className="legend">
            <h3>Categories</h3>
            {categories.map(([category, count]) => (
                <div key={category} className="legend-item">
                    <div
                        className="legend-color"
                        style={{
                            background: getCategoryColor(category),
                        }}
                    />
                    <span>{category}</span>
                    <span style={{ marginLeft: 'auto', color: '#64748b' }}>
                        {count}
                    </span>
                </div>
            ))}
        </div>
    );
}

export function ControlsHelp() {
    return (
        <div className="controls-help">
            <h3>Controls</h3>
            <p>
                <span>Rotate</span>
                <kbd>Left Click + Drag</kbd>
            </p>
            <p>
                <span>Pan</span>
                <kbd>Right Click + Drag</kbd>
            </p>
            <p>
                <span>Zoom</span>
                <kbd>Scroll</kbd>
            </p>
            <p>
                <span>Select</span>
                <kbd>Click Node</kbd>
            </p>
            <p>
                <span>Deselect</span>
                <kbd>ESC</kbd>
            </p>
        </div>
    );
}

export function ZoomIndicator() {
    const { zoomLevel } = useGraphStore();

    const getLevelName = () => {
        if (zoomLevel > 100) return 'Overview';
        if (zoomLevel > 40) return 'Directories';
        return 'Files';
    };

    return (
        <div className="zoom-indicator">
            <h3>Zoom Level</h3>
            <div className="zoom-level">{getLevelName()}</div>
            <div className="zoom-description">
                Distance: {zoomLevel.toFixed(0)} units
            </div>
        </div>
    );
}

function getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
        app: '#3b82f6',
        components: '#10b981',
        lib: '#f59e0b',
        hooks: '#8b5cf6',
        contexts: '#ec4899',
        packages: '#f97316',
        api: '#06b6d4',
        electron: '#6366f1',
        scripts: '#84cc16',
        types: '#14b8a6',
        default: '#64748b',
    };
    return colors[category] || colors.default;
}
