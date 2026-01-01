'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { DependencyData } from '@/lib/store';

interface EdgesProps {
    data: DependencyData;
    zoomLevel: number;
}

// Edge visibility based on zoom level
const EDGE_VISIBILITY = {
    packages: 'inter-package',
    directories: 'inter-directory',
    files: 'all'
};

export function Edges({ data, zoomLevel }: EdgesProps) {
    const groupRef = useRef<THREE.Group>(null);

    // Filter and create edges based on zoom level
    const { edges, curvePoints } = useMemo(() => {
        const result: Array<{
            id: string;
            source: [number, number, number];
            target: [number, number, number];
            type: string;
        }> = [];

        // Get node positions (would be from layout engine in real implementation)
        const nodePositions = new Map<string, [number, number, number]>();
        data.nodes.forEach(node => {
            // Generate deterministic positions based on path
            const hash = node.path.split('').reduce((acc, char) => {
                return char.charCodeAt(0) + ((acc << 5) - acc);
            }, 0);
            const angle = (hash % 360) * (Math.PI / 180);
            const radius = 10 + (hash % 50);
            nodePositions.set(node.id, [
                Math.cos(angle) * radius,
                (hash % 20) - 10,
                Math.sin(angle) * radius
            ]);
        });

        // Add package-level positions
        data.packages.forEach(pkg => {
            const hash = pkg.id.split('').reduce((acc, char) => {
                return char.charCodeAt(0) + ((acc << 5) - acc);
            }, 0);
            const angle = (hash % 360) * (Math.PI / 180);
            const radius = 30 + (pkg.nodes.length * 2);
            nodePositions.set(pkg.id, [
                Math.cos(angle) * radius,
                (hash % 10) - 5,
                Math.sin(angle) * radius
            ]);
        });

        // Add directory positions
        const dirNodes = new Set<string>();
        data.nodes.forEach(node => {
            const dir = node.path.split('/')[0];
            if (!dirNodes.has(dir)) {
                dirNodes.add(dir);
                const hash = dir.split('').reduce((acc, char) => {
                    return char.charCodeAt(0) + ((acc << 5) - acc);
                }, 0);
                const angle = (hash % 360) * (Math.PI / 180);
                const radius = 20;
                nodePositions.set(dir, [
                    Math.cos(angle) * radius,
                    (hash % 10) - 5,
                    Math.sin(angle) * radius
                ]);
            }
        });

        // Filter edges based on zoom level
        data.edges.forEach(edge => {
            const sourceDir = edge.source.split('/')[0];
            const targetDir = edge.target.split('/')[0];

            const sourcePos = nodePositions.get(edge.source);
            const targetPos = nodePositions.get(edge.target);

            if (sourcePos && targetPos) {
                result.push({
                    id: edge.id,
                    source: sourcePos,
                    target: targetPos,
                    type: edge.type
                });
            }
        });

        return { edges: result, curvePoints: nodePositions };
    }, [data, zoomLevel]);

    return (
        <group ref={groupRef}>
            {edges.map((edge) => (
                <EdgeLine
                    key={edge.id}
                    source={edge.source}
                    target={edge.target}
                    type={edge.type}
                />
            ))}
        </group>
    );
}

interface EdgeLineProps {
    source: [number, number, number];
    target: [number, number, number];
    type: string;
}

function EdgeLine({ source, target, type }: EdgeLineProps) {
    const lineRef = useRef<THREE.Line>(null);
    const glowRef = useRef<THREE.Line>(null);

    // Create curved path for edge
    const points = useMemo(() => {
        const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(...source),
            new THREE.Vector3(
                (source[0] + target[0]) / 2 + (Math.random() - 0.5) * 5,
                (source[1] + target[1]) / 2 + 5,
                (source[2] + target[2]) / 2 + (Math.random() - 0.5) * 5
            ),
            new THREE.Vector3(...target)
        );
        return curve.getPoints(20);
    }, [source, target]);

    // Create glow points
    const glowPoints = useMemo(() => {
        return points.map(p => p.clone());
    }, [points]);

    // Get color based on import type
    const color = useMemo(() => {
        switch (type) {
            case 'aliased': return '#3b82f6';  // Blue for @/ imports
            case 'relative': return '#10b981'; // Green for relative imports
            case 'package': return '#f59e0b';  // Amber for package imports
            default: return '#64748b';         // Slate for unknown
        }
    }, [type]);

    useFrame((state) => {
        if (lineRef.current) {
            // Animate line dash offset for flow effect
            const material = lineRef.current.material as THREE.LineDashedMaterial;
            if (material.uniforms && 'dashOffset' in material.uniforms) {
                material.uniforms.dashOffset.value = -state.clock.elapsedTime * 0.5;
            }
        }
    });

    return (
        <group>
            {/* Main edge line */}
            <line ref={lineRef}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        count={points.length}
                        array={new Float32Array(points.flatMap(p => [p.x, p.y, p.z]))}
                        itemSize={3}
                    />
                </bufferGeometry>
                <lineDashedMaterial
                    color={color}
                    transparent
                    opacity={0.4}
                    dashSize={0.5}
                    gapSize={0.2}
                    linewidth={1}
                />
            </line>

            {/* Glow effect */}
            <line ref={glowRef}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        count={glowPoints.length}
                        array={new Float32Array(glowPoints.flatMap(p => [p.x, p.y, p.z]))}
                        itemSize={3}
                    />
                </bufferGeometry>
                <lineBasicMaterial
                    color={color}
                    transparent
                    opacity={0.15}
                    linewidth={2}
                />
            </line>

            {/* Source and target dots */}
            <mesh position={source}>
                <sphereGeometry args={[0.15, 8, 8]} />
                <meshBasicMaterial color={color} />
            </mesh>
            <mesh position={target}>
                <sphereGeometry args={[0.15, 8, 8]} />
                <meshBasicMaterial color={color} />
            </mesh>
        </group>
    );
}
