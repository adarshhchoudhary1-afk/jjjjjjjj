'use client';

import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { DependencyData, NodeData } from '@/lib/store';
import { useGraphStore } from '@/lib/store';
import { LayoutEngine } from '@/lib/LayoutEngine';

interface NodesProps {
    data: DependencyData;
    zoomLevel: number;
    hoveredId: string | null;
    onPointerMove: (event: any) => void;
    onClick: (event: any) => void;
}

// LOD Thresholds
const LOD_THRESHOLDS = {
    packages: 100,      // Zoom > 100: Show packages
    directories: 40,    // Zoom 40-100: Show directories
    files: 0            // Zoom 0-40: Show files
};

export function Nodes({ data, zoomLevel, hoveredId, onPointerMove, onClick }: NodesProps) {
    const { setZoomLevel, cameraPosition } = useGraphStore();
    const groupRef = useRef<THREE.Group>(null);
    const layoutEngineRef = useRef<LayoutEngine | null>(null);
    const nodesRef = useRef<Map<string, THREE.Mesh>>(new Map());

    // Determine what to show based on zoom level
    const showLevel = useMemo(() => {
        if (zoomLevel > LOD_THRESHOLDS.packages) return 'packages';
        if (zoomLevel > LOD_THRESHOLDS.directories) return 'directories';
        return 'files';
    }, [zoomLevel]);

    // Initialize layout engine and run layout
    useEffect(() => {
        const engine = new LayoutEngine();
        layoutEngineRef.current = engine;

        if (showLevel === 'packages') {
            engine.initializePackageLayout(data);
        } else if (showLevel === 'directories') {
            engine.initializeDirectoryLayout(data);
        } else {
            engine.initializeFileLayout(data);
        }

        // Run simulation
        engine.simulate(100);
        engine.centerLayout();
    }, [data, showLevel]);

    // Get positions from layout engine
    const positions = useMemo(() => {
        if (!layoutEngineRef.current) return new Map();
        return layoutEngineRef.current.getPositions();
    }, [data, showLevel]);

    // Create node geometries based on level
    const nodes = useMemo(() => {
        const result: Array<NodeData & { position: [number, number, number] }> = [];

        if (showLevel === 'packages') {
            data.packages.forEach(pkg => {
                const pos = positions.get(pkg.id);
                if (pos) {
                    result.push({
                        ...pkg as any,
                        name: pkg.name,
                        type: 'package',
                        category: pkg.category,
                        color: pkg.color,
                        size: pkg.nodes.length,
                        imports: [],
                        importedBy: [],
                        position: [pos.x, pos.y, pos.z]
                    });
                }
            });
        } else if (showLevel === 'directories') {
            const dirs = new Set<string>();
            data.nodes.forEach(node => {
                const dir = node.path.split('/')[0];
                if (!dirs.has(dir)) {
                    dirs.add(dir);
                    const pos = positions.get(dir);
                    if (pos) {
                        const fileCount = data.nodes.filter(n => n.path.startsWith(dir + '/')).length;
                        result.push({
                            ...node,
                            id: dir,
                            name: dir,
                            type: 'directory',
                            category: node.category,
                            color: node.color,
                            size: fileCount,
                            imports: [],
                            importedBy: [],
                            position: [pos.x, pos.y, pos.z]
                        });
                    }
                }
            });
        } else {
            // Show individual files
            data.nodes.forEach(node => {
                const pos = positions.get(node.id);
                if (pos) {
                    result.push({
                        ...node,
                        position: [pos.x, pos.y, pos.z]
                    });
                }
            });
        }

        return result;
    }, [data, showLevel, positions]);

    // Animate nodes on frame
    useFrame((state) => {
        if (!groupRef.current) return;

        const time = state.clock.getElapsedTime();

        groupRef.current.children.forEach((child) => {
            if (child.userData.baseY !== undefined) {
                child.position.y = child.userData.baseY + Math.sin(time * 0.5 + child.position.x * 0.1) * 0.2;
            }
        });
    });

    // Update zoom level based on camera distance
    useEffect(() => {
        const distance = Math.sqrt(
            cameraPosition[0] ** 2 +
            cameraPosition[1] ** 2 +
            cameraPosition[2] ** 2
        );
        setZoomLevel(distance);
    }, [cameraPosition, setZoomLevel]);

    return (
        <group ref={groupRef}>
            {nodes.map((node) => (
                <NodeMesh
                    key={node.id}
                    node={node}
                    hovered={hoveredId === node.id}
                    showLevel={showLevel}
                    onPointerMove={onPointerMove}
                    onClick={onClick}
                />
            ))}
        </group>
    );
}

interface NodeMeshProps {
    node: NodeData & { position: [number, number, number] };
    hovered: boolean;
    showLevel: string;
    onPointerMove: (event: any) => void;
    onClick: (event: any) => void;
}

function NodeMesh({ node, hovered, showLevel, onPointerMove, onClick }: NodeMeshProps) {
    const meshRef = useRef<THREE.Mesh>(null);
    const glowRef = useRef<THREE.Mesh>(null);

    // Scale based on zoom level and node size
    const scale = useMemo(() => {
        const baseSize = showLevel === 'packages' ? 3 :
                        showLevel === 'directories' ? 2 : Math.min(1.5, Math.max(0.5, node.size));
        return hovered ? baseSize * 1.3 : baseSize;
    }, [showLevel, node.size, hovered]);

    // Color with glow effect
    const color = useMemo(() => {
        return new THREE.Color(node.color);
    }, [node.color]);

    useFrame((state) => {
        if (meshRef.current) {
            // Pulse effect for hovered nodes
            if (hovered) {
                const scale = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.05;
                meshRef.current.scale.setScalar(scale);
            } else {
                meshRef.current.scale.setScalar(1);
            }
        }
        if (glowRef.current) {
            glowRef.current.rotation.y += 0.01;
            glowRef.current.rotation.x += 0.005;
        }
    });

    const geometry = useMemo(() => {
        if (showLevel === 'packages') {
            return <boxGeometry args={[scale, scale * 0.6, scale]} />;
        } else if (showLevel === 'directories') {
            return <cylinderGeometry args={[scale * 0.5, scale * 0.5, scale, 6]} />;
        } else {
            return <sphereGeometry args={[scale * 0.3, 16, 16]} />;
        }
    }, [showLevel, scale]);

    return (
        <group position={node.position}>
            {/* Main node */}
            <mesh
                ref={meshRef}
                userData={{ nodeId: node.id }}
                onPointerMove={onPointerMove}
                onClick={onClick}
                onPointerOver={(e) => {
                    e.stopPropagation();
                    document.body.style.cursor = 'pointer';
                }}
                onPointerOut={(e) => {
                    e.stopPropagation();
                    document.body.style.cursor = 'default';
                }}
            >
                {geometry}
                <meshStandardMaterial
                    color={color}
                    emissive={color}
                    emissiveIntensity={hovered ? 0.5 : 0.2}
                    metalness={0.3}
                    roughness={0.4}
                    transparent
                    opacity={hovered ? 1 : 0.85}
                />
            </mesh>

            {/* Glow effect for hovered nodes */}
            {hovered && (
                <mesh ref={glowRef} scale={1.5}>
                    <sphereGeometry args={[scale * 0.4, 16, 16]} />
                    <meshBasicMaterial
                        color={color}
                        transparent
                        opacity={0.15}
                        side={THREE.BackSide}
                    />
                </mesh>
            )}

            {/* Label for packages and directories */}
            {(showLevel === 'packages' || showLevel === 'directories') && (
                <Label
                    text={node.name}
                    hovered={hovered}
                    scale={scale}
                />
            )}
        </group>
    );
}

interface LabelProps {
    text: string;
    hovered: boolean;
    scale: number;
}

function Label({ text, hovered, scale }: LabelProps) {
    const groupRef = useRef<THREE.Group>(null);
    const textRef = useRef<THREE.Mesh>(null);

    useFrame((state) => {
        if (groupRef.current) {
            // Make label always face camera
            groupRef.current.lookAt(state.camera.position);
        }
    });

    return (
        <group ref={groupRef} position={[0, scale + 1.5, 0]}>
            <mesh ref={textRef}>
                <planeGeometry args={[text.length * 0.6 + 1, 1]} />
                <meshBasicMaterial
                    transparent
                    opacity={hovered ? 0.9 : 0.7}
                    depthTest={false}
                />
            </mesh>
            {/* Simple sprite-based text would be better for performance */}
        </group>
    );
}
