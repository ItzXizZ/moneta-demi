export interface SignalState {
  isLit: boolean;
  intensity: number; // 0 to 1
  depth: number; // 0 = source, 1-3 = neighbors
  timestamp?: number; // When signal started
}

export interface Node {
  id: string;
  x: number;
  y: number;
  radius: number;
  connections: string[]; // IDs of connected nodes
  signalState: SignalState;
}

export interface Edge {
  from: string;
  to: string;
}

export interface NetworkGraph {
  nodes: Map<string, Node>;
  edges: Edge[];
}

export interface DragState {
  isDragging: boolean;
  nodeId: string | null;
  offsetX: number;
  offsetY: number;
}
