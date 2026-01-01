import { create } from 'zustand';

export interface NodeData {
    id: string;
    path: string;
    name: string;
    type: string;
    category: string;
    color: string;
    size: number;
    imports: string[];
    importedBy: string[];
    x?: number;
    y?: number;
    z?: number;
}

export interface EdgeData {
    id: string;
    source: string;
    target: string;
    type: string;
}

export interface DependencyData {
    nodes: NodeData[];
    edges: EdgeData[];
    packages: Array<{
        id: string;
        name: string;
        category: string;
        color: string;
        nodes: string[];
        totalImports: number;
        totalImportedBy: number;
    }>;
    topLevelDirs: string[];
    stats: {
        totalFiles: number;
        totalEdges: number;
        categories: Record<string, number>;
    };
    metadata: {
        generatedAt: string;
        projectRoot: string;
    };
}

interface GraphState {
    // Data
    data: DependencyData | null;
    hoveredNode: NodeData | null;
    selectedNode: NodeData | null;
    searchQuery: string;

    // View state
    zoomLevel: number; // 0 = packages, 1 = directories, 2 = files
    cameraPosition: [number, number, number];

    // Actions
    setData: (data: DependencyData) => void;
    setHoveredNode: (node: NodeData | null) => void;
    setSelectedNode: (node: NodeData | null) => void;
    setSearchQuery: (query: string) => void;
    setZoomLevel: (level: number) => void;
    setCameraPosition: (position: [number, number, number]) => void;
    focusOnNode: (nodeId: string) => void;
}

export const useGraphStore = create<GraphState>((set, get) => ({
    data: null,
    hoveredNode: null,
    selectedNode: null,
    searchQuery: '',
    zoomLevel: 0,
    cameraPosition: [0, 0, 100],

    setData: (data) => set({ data }),
    setHoveredNode: (node) => set({ hoveredNode: node }),
    setSelectedNode: (node) => set({ selectedNode: node }),
    setSearchQuery: (query) => set({ searchQuery: query }),
    setZoomLevel: (level) => set({ zoomLevel: Math.max(0, Math.min(2, level)) }),
    setCameraPosition: (position) => set({ cameraPosition: position }),

    focusOnNode: (nodeId) => {
        const { data } = get();
        if (!data) return;

        const node = data.nodes.find(n => n.id === nodeId);
        if (node && node.x !== undefined) {
            set({
                selectedNode: node,
                zoomLevel: 2,
                cameraPosition: [node.x, node.y || 0, 30]
            });
        }
    }
}));
