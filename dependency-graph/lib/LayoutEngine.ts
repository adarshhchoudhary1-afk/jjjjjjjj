import * as THREE from 'three';
import type { NodeData, EdgeData, DependencyData } from './store';

interface ForceNode extends NodeData {
    vx: number;
    vy: number;
    vz: number;
    fx?: number;
    fy?: number;
    fz?: number;
}

interface ForceEdge {
    source: ForceNode;
    target: ForceNode;
}

interface SimulationNode {
    id: string;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    radius: number;
    category: string;
}

interface SimulationConfig {
    nodeStrength: number;
    linkStrength: number;
    linkDistance: number;
    chargeStrength: number;
    centerForce: number;
    collisionRadius: number;
    iterations: number;
    damping: number;
}

const DEFAULT_CONFIG: SimulationConfig = {
    nodeStrength: 30,
    linkStrength: 0.1,
    linkDistance: 8,
    chargeStrength: -50,
    centerForce: 0.05,
    collisionRadius: 2,
    iterations: 300,
    damping: 0.9
};

export class LayoutEngine {
    private nodes: SimulationNode[] = [];
    private edges: SimulationEdge[] = [];
    private config: SimulationConfig;
    private nodeMap: Map<string, SimulationNode> = new Map();

    constructor(config: Partial<SimulationConfig> = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    /**
     * Initialize layout for package-level view (LOD 0)
     */
    initializePackageLayout(data: DependencyData): void {
        this.nodes = [];
        this.edges = [];
        this.nodeMap.clear();

        const packages = data.packages;
        const packageCount = packages.length;

        // Position packages in a circle/spiral
        const radius = Math.max(20, packageCount * 3);

        packages.forEach((pkg, i) => {
            const angle = (i / packageCount) * Math.PI * 2;
            const r = radius * (0.8 + Math.random() * 0.4);

            const node: SimulationNode = {
                id: pkg.id,
                x: Math.cos(angle) * r + (Math.random() - 0.5) * 5,
                y: (Math.random() - 0.5) * 10,
                z: Math.sin(angle) * r + (Math.random() - 0.5) * 5,
                vx: 0,
                vy: 0,
                vz: 0,
                radius: 3 + Math.log(pkg.nodes.length + 1) * 0.5,
                category: pkg.category
            };

            this.nodes.push(node);
            this.nodeMap.set(pkg.id, node);
        });

        // Create edges between packages based on cross-package imports
        const packageImportMap: Map<string, Set<string>> = new Map();
        data.edges.forEach(edge => {
            const sourcePkg = this.getPackageId(edge.source);
            const targetPkg = this.getPackageId(edge.target);

            if (sourcePkg && targetPkg && sourcePkg !== targetPkg) {
                const set = packageImportMap.get(sourcePkg) || new Set();
                set.add(targetPkg);
                packageImportMap.set(sourcePkg, set);
            }
        });

        packageImportMap.forEach((targets, source) => {
            targets.forEach(target => {
                const sourceNode = this.nodeMap.get(source);
                const targetNode = this.nodeMap.get(target);
                if (sourceNode && targetNode) {
                    this.edges.push({
                        source: sourceNode,
                        target: targetNode,
                        strength: 0.3
                    });
                }
            });
        });
    }

    /**
     * Initialize layout for file-level view (LOD 2)
     */
    initializeFileLayout(data: DependencyData): void {
        this.nodes = [];
        this.edges = [];
        this.nodeMap.clear();

        // Create nodes for all files
        data.nodes.forEach((node, i) => {
            const angle = (i / data.nodes.length) * Math.PI * 2;
            const radius = Math.sqrt(data.nodes.length) * 2;

            const simNode: SimulationNode = {
                id: node.id,
                x: Math.cos(angle) * radius + (Math.random() - 0.5) * 2,
                y: (Math.random() - 0.5) * 20,
                z: Math.sin(angle) * radius + (Math.random() - 0.5) * 2,
                vx: 0,
                vy: 0,
                vz: 0,
                radius: Math.min(1.5, Math.max(0.5, Math.sqrt(node.size))),
                category: node.category
            };

            this.nodes.push(simNode);
            this.nodeMap.set(node.id, simNode);
        });

        // Create edges for all imports
        data.edges.forEach(edge => {
            const sourceNode = this.nodeMap.get(edge.source);
            const targetNode = this.nodeMap.get(edge.target);

            if (sourceNode && targetNode) {
                this.edges.push({
                    source: sourceNode,
                    target: targetNode,
                    strength: 0.1
                });
            }
        });
    }

    /**
     * Initialize layout for directory-level view (LOD 1)
     */
    initializeDirectoryLayout(data: DependencyData): void {
        this.nodes = [];
        this.edges = [];
        this.nodeMap.clear();

        // Group files by top-level directory
        const dirGroups: Map<string, SimulationNode[]> = new Map();
        const dirNames: Set<string> = new Set();

        data.nodes.forEach(node => {
            const parts = node.path.split('/');
            const topDir = parts[0];
            dirNames.add(topDir);

            if (!dirGroups.has(topDir)) {
                dirGroups.set(topDir, []);
            }
            dirGroups.get(topDir)!.push({
                id: node.id,
                x: 0,
                y: 0,
                z: 0,
                vx: 0,
                vy: 0,
                vz: 0,
                radius: 1,
                category: node.category
            } as SimulationNode);
        });

        // Create directory nodes
        const dirs = Array.from(dirGroups.keys());
        dirs.forEach((dir, i) => {
            const angle = (i / dirs.length) * Math.PI * 2;
            const radius = 15 + Math.random() * 5;

            const node: SimulationNode = {
                id: dir,
                x: Math.cos(angle) * radius,
                y: (Math.random() - 0.5) * 5,
                z: Math.sin(angle) * radius,
                vx: 0,
                vy: 0,
                vz: 0,
                radius: 4 + dirGroups.get(dir)!.length * 0.1,
                category: data.nodes.find(n => n.path.startsWith(dir + '/'))?.category || 'default'
            };

            this.nodes.push(node);
            this.nodeMap.set(dir, node);
        });

        // Add edges between directories based on imports
        const dirImportMap: Map<string, Set<string>> = new Map();
        data.edges.forEach(edge => {
            const sourceDir = this.getPackageId(edge.source);
            const targetDir = this.getPackageId(edge.target);

            if (sourceDir && targetDir && sourceDir !== targetDir) {
                const set = dirImportMap.get(sourceDir) || new Set();
                set.add(targetDir);
                dirImportMap.set(sourceDir, set);
            }
        });

        dirImportMap.forEach((targets, source) => {
            targets.forEach(target => {
                const sourceNode = this.nodeMap.get(source);
                const targetNode = this.nodeMap.get(target);
                if (sourceNode && targetNode) {
                    this.edges.push({
                        source: sourceNode,
                        target: targetNode,
                        strength: 0.2
                    });
                }
            });
        });
    }

    /**
     * Run force-directed simulation
     */
    simulate(iterations?: number): void {
        const iters = iterations || this.config.iterations;

        for (let i = 0; i < iters; i++) {
            this.tick();
        }
    }

    /**
     * Run simulation incrementally (for animation)
     */
    tick(): void {
        const { linkStrength, linkDistance, chargeStrength, centerForce, collisionRadius, damping } = this.config;

        // Reset forces
        this.nodes.forEach(node => {
            node.vx *= damping;
            node.vy *= damping;
            node.vz *= damping;
        });

        // Link forces (edges)
        this.edges.forEach(edge => {
            const dx = edge.target.x - edge.source.x;
            const dy = edge.target.y - edge.source.y;
            const dz = edge.target.z - edge.source.z;
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

            const force = (distance - linkDistance) * linkStrength;
            const fx = (dx / distance) * force;
            const fy = (dy / distance) * force;
            const fz = (dz / distance) * force;

            edge.source.vx += fx;
            edge.source.vy += fy;
            edge.source.vz += fz;
            edge.target.vx -= fx;
            edge.target.vy -= fy;
            edge.target.vz -= fz;
        });

        // Charge forces (repulsion between nodes)
        this.nodes.forEach(node => {
            this.nodes.forEach(other => {
                if (node === other) return;

                const dx = node.x - other.x;
                const dy = node.y - other.y;
                const dz = node.z - other.z;
                const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

                if (distance < 50) {
                    const force = chargeStrength / (distance * distance);
                    const fx = (dx / distance) * force;
                    const fy = (dy / distance) * force;
                    const fz = (dz / distance) * force;

                    node.vx += fx;
                    node.vy += fy;
                    node.vz += fz;
                }
            });
        });

        // Center force
        this.nodes.forEach(node => {
            node.vx -= node.x * centerForce;
            node.vy -= node.y * centerForce;
            node.vz -= node.z * centerForce;
        });

        // Collision detection
        this.nodes.forEach(node => {
            this.nodes.forEach(other => {
                if (node === other) return;

                const dx = node.x - other.x;
                const dy = node.y - other.y;
                const dz = node.z - other.z;
                const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
                const minDist = node.radius + other.radius + collisionRadius;

                if (distance < minDist) {
                    const force = (minDist - distance) * 0.5;
                    const fx = (dx / distance) * force;
                    const fy = (dy / distance) * force;
                    const fz = (dz / distance) * force;

                    node.vx += fx;
                    node.vy += fy;
                    node.vz += fz;
                }
            });
        });

        // Apply velocities
        this.nodes.forEach(node => {
            node.x += node.vx;
            node.y += node.vy;
            node.z += node.vz;
        });
    }

    /**
     * Get node positions as a map
     */
    getPositions(): Map<string, { x: number; y: number; z: number }> {
        const positions = new Map();
        this.nodes.forEach(node => {
            positions.set(node.id, { x: node.x, y: node.y, z: node.z });
        });
        return positions;
    }

    /**
     * Get all nodes
     */
    getNodes(): SimulationNode[] {
        return this.nodes;
    }

    /**
     * Get all edges
     */
    getEdges(): SimulationEdge[] {
        return this.edges;
    }

    /**
     * Center the layout at origin
     */
    centerLayout(): void {
        if (this.nodes.length === 0) return;

        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;

        this.nodes.forEach(node => {
            minX = Math.min(minX, node.x);
            maxX = Math.max(maxX, node.x);
            minY = Math.min(minY, node.y);
            maxY = Math.max(maxY, node.y);
            minZ = Math.min(minZ, node.z);
            maxZ = Math.max(maxZ, node.z);
        });

        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        const centerZ = (minZ + maxZ) / 2;

        this.nodes.forEach(node => {
            node.x -= centerX;
            node.y -= centerY;
            node.z -= centerZ;
        });
    }

    private getPackageId(filePath: string): string | null {
        const parts = filePath.split('/');
        return parts[0] || null;
    }
}

interface SimulationEdge {
    source: SimulationNode;
    target: SimulationNode;
    strength: number;
}
