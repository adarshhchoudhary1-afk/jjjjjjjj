'use client';

import { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { useGraphStore } from '@/lib/store';
import { Nodes } from './Nodes';
import { Edges } from './Edges';
import { HoverTooltip } from './HoverTooltip';

function SceneContent() {
    const { data, setHoveredNode, setSelectedNode, setCameraPosition, zoomLevel } = useGraphStore();
    const controlsRef = useRef<any>(null);
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    const handlePointerMove = useCallback((event: any) => {
        const intersect = event.intersections?.[0];
        if (intersect?.object?.userData?.nodeId) {
            setHoveredId(intersect.object.userData.nodeId);
            if (data) {
                const node = data.nodes.find(n => n.id === intersect.object.userData.nodeId);
                if (node) setHoveredNode(node);
            }
        } else {
            setHoveredId(null);
            setHoveredNode(null);
        }
    }, [data, setHoveredNode]);

    const handleClick = useCallback((event: any) => {
        const intersect = event.intersections?.[0];
        if (intersect?.object?.userData?.nodeId) {
            if (data) {
                const node = data.nodes.find(n => n.id === intersect.object.userData.nodeId);
                if (node) {
                    setSelectedNode(node);
                    if (controlsRef.current) {
                        const position = intersect.object.position;
                        controlsRef.current.target.set(position.x, position.y, position.z);
                    }
                }
            }
        } else {
            setSelectedNode(null);
        }
    }, [data, setSelectedNode]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setSelectedNode(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [setSelectedNode]);

    if (!data) return null;

    return (
        <>
            {/* Lighting */}
            <ambientLight intensity={0.4} />
            <directionalLight position={[10, 10, 5]} intensity={0.8} color="#ffffff" />
            <directionalLight position={[-10, -10, -5]} intensity={0.3} color="#3b82f6" />
            <pointLight position={[0, 10, 0]} intensity={0.5} color="#8b5cf6" />

            {/* Background */}
            <color attach="background" args={['#0a0a0f']} />
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

            {/* Graph Content */}
            <group>
                <Nodes
                    data={data}
                    zoomLevel={zoomLevel}
                    hoveredId={hoveredId}
                    onPointerMove={handlePointerMove}
                    onClick={handleClick}
                />
                <Edges data={data} zoomLevel={zoomLevel} />
            </group>

            {/* Controls */}
            <OrbitControls
                ref={controlsRef}
                enableDamping
                dampingFactor={0.05}
                minDistance={5}
                maxDistance={200}
                zoomSpeed={0.5}
                rotateSpeed={0.5}
                onChange={(e) => {
                    if (controlsRef.current) {
                        const pos = controlsRef.current.object.position;
                        setCameraPosition([pos.x, pos.y, pos.z]);
                    }
                }}
            />
        </>
    );
}

export function Scene() {
    const { data, setData, zoomLevel, setZoomLevel } = useGraphStore();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // Load dependency data
        fetch('/data/dependencies.json')
            .then(res => {
                if (!res.ok) throw new Error('Failed to load dependency data');
                return res.json();
            })
            .then(jsonData => {
                setData(jsonData);
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, [setData]);

    // Zoom level based on camera distance
    useEffect(() => {
        const updateZoomLevel = () => {
            // This will be handled by the camera position in store
        };
        // Camera distance is handled in store via controls
    }, [zoomLevel]);

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loading-spinner" />
                <div className="loading-text">Loading dependency graph...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="loading-screen">
                <div className="loading-text" style={{ color: '#ef4444' }}>
                    Error: {error}
                </div>
                <p style={{ marginTop: 16, fontSize: 14, color: '#64748b' }}>
                    Run `node scripts/analyze-dependencies.mjs` first to generate the data.
                </p>
            </div>
        );
    }

    return (
        <div id="canvas-container">
            <Canvas
                camera={{ position: [0, 30, 60], fov: 60, near: 0.1, far: 1000 }}
                gl={{ antialias: true, alpha: false }}
                onPointerMove={(e) => {
                    // Handle global pointer move
                }}
            >
                <SceneContent />
            </Canvas>
            <HoverTooltip />
        </div>
    );
}
