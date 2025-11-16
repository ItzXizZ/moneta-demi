"use client";

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Node, NetworkGraph, DragState } from '@/types/network';

const NetworkCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [graph, setGraph] = useState<NetworkGraph>({ nodes: new Map(), edges: [] });
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    nodeId: null,
    offsetX: 0,
    offsetY: 0,
  });
  const animationFrameRef = useRef<number>();

  // Initialize network graph
  useEffect(() => {
    const nodes = new Map<string, Node>();
    const edges = [];

    // Create sample network (10 nodes in a network pattern)
    const nodeCount = 10;
    const centerX = 400;
    const centerY = 300;
    const radius = 200;

    for (let i = 0; i < nodeCount; i++) {
      const angle = (i / nodeCount) * Math.PI * 2;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;

      nodes.set(`node-${i}`, {
        id: `node-${i}`,
        x,
        y,
        radius: 30,
        connections: [],
        signalState: {
          isLit: false,
          intensity: 0,
          depth: 0,
        },
      });
    }

    // Create connections (each node connects to 2-3 neighbors)
    for (let i = 0; i < nodeCount; i++) {
      const currentNode = nodes.get(`node-${i}`)!;

      // Connect to next node
      const next = (i + 1) % nodeCount;
      currentNode.connections.push(`node-${next}`);
      edges.push({ from: `node-${i}`, to: `node-${next}` });

      // Connect to node 2 steps ahead (for more interesting network)
      const next2 = (i + 2) % nodeCount;
      currentNode.connections.push(`node-${next2}`);
      edges.push({ from: `node-${i}`, to: `node-${next2}` });

      // Some nodes connect across (for interesting patterns)
      if (i % 3 === 0) {
        const across = (i + 5) % nodeCount;
        currentNode.connections.push(`node-${across}`);
        edges.push({ from: `node-${i}`, to: `node-${across}` });
      }
    }

    setGraph({ nodes, edges });
  }, []);

  // Signal propagation using BFS
  const propagateSignal = useCallback((sourceNodeId: string) => {
    setGraph((prevGraph) => {
      const newNodes = new Map(prevGraph.nodes);
      const queue: Array<{ id: string; depth: number }> = [{ id: sourceNodeId, depth: 0 }];
      const visited = new Set<string>();
      const timestamp = Date.now();

      while (queue.length > 0) {
        const { id, depth } = queue.shift()!;

        if (visited.has(id) || depth > 3) continue;
        visited.add(id);

        const node = newNodes.get(id);
        if (!node) continue;

        // Calculate intensity based on depth (dimmer as it propagates)
        let intensity = 1;
        if (depth === 1) intensity = 0.7;
        else if (depth === 2) intensity = 0.4;
        else if (depth === 3) intensity = 0.2;

        // Update node signal state
        node.signalState = {
          isLit: true,
          intensity,
          depth,
          timestamp: timestamp + depth * 200, // Delay based on depth
        };

        // Add connected nodes to queue
        for (const connectedId of node.connections) {
          if (!visited.has(connectedId)) {
            queue.push({ id: connectedId, depth: depth + 1 });
          }
        }
      }

      return { ...prevGraph, nodes: newNodes };
    });

    // Clear signals after animation completes
    setTimeout(() => {
      setGraph((prevGraph) => {
        const newNodes = new Map(prevGraph.nodes);
        newNodes.forEach((node) => {
          node.signalState = { isLit: false, intensity: 0, depth: 0 };
        });
        return { ...prevGraph, nodes: newNodes };
      });
    }, 2000);
  }, []);

  // Get node at mouse position
  const getNodeAtPosition = useCallback(
    (x: number, y: number): Node | null => {
      for (const node of graph.nodes.values()) {
        const dx = x - node.x;
        const dy = y - node.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance <= node.radius) {
          return node;
        }
      }
      return null;
    },
    [graph.nodes]
  );

  // Mouse down handler - start dragging
  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const node = getNodeAtPosition(x, y);
      if (node) {
        setDragState({
          isDragging: true,
          nodeId: node.id,
          offsetX: x - node.x,
          offsetY: y - node.y,
        });
      }
    },
    [getNodeAtPosition]
  );

  // Mouse move handler - drag node in real-time
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!dragState.isDragging || !dragState.nodeId) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setGraph((prevGraph) => {
        const newNodes = new Map(prevGraph.nodes);
        const node = newNodes.get(dragState.nodeId!);
        if (node) {
          node.x = x - dragState.offsetX;
          node.y = y - dragState.offsetY;
        }
        return { ...prevGraph, nodes: newNodes };
      });
    },
    [dragState]
  );

  // Mouse up handler - stop dragging
  const handleMouseUp = useCallback(() => {
    setDragState({
      isDragging: false,
      nodeId: null,
      offsetX: 0,
      offsetY: 0,
    });
  }, []);

  // Double click handler - trigger signal
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const node = getNodeAtPosition(x, y);
      if (node) {
        propagateSignal(node.id);
      }
    },
    [getNodeAtPosition, propagateSignal]
  );

  // Render function with liquid glass aesthetic
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas with dark background
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const currentTime = Date.now();

    // Draw edges (connections)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    graph.edges.forEach((edge) => {
      const fromNode = graph.nodes.get(edge.from);
      const toNode = graph.nodes.get(edge.to);
      if (fromNode && toNode) {
        ctx.beginPath();
        ctx.moveTo(fromNode.x, fromNode.y);
        ctx.lineTo(toNode.x, toNode.y);
        ctx.stroke();
      }
    });

    // Draw nodes (circles) with liquid glass effect
    graph.nodes.forEach((node) => {
      ctx.save();

      // Calculate signal animation
      let glowIntensity = 0;
      if (node.signalState.isLit && node.signalState.timestamp) {
        const elapsed = currentTime - node.signalState.timestamp;
        if (elapsed >= 0 && elapsed < 1000) {
          // Pulse animation
          const progress = elapsed / 1000;
          glowIntensity = node.signalState.intensity * (1 - progress * 0.5);
        }
      }

      // Draw glow if signal is active
      if (glowIntensity > 0) {
        const gradient = ctx.createRadialGradient(
          node.x,
          node.y,
          0,
          node.x,
          node.y,
          node.radius * 2
        );
        gradient.addColorStop(0, `rgba(255, 255, 0, ${glowIntensity * 0.6})`);
        gradient.addColorStop(0.5, `rgba(255, 255, 0, ${glowIntensity * 0.3})`);
        gradient.addColorStop(1, 'rgba(255, 255, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw liquid glass circle
      // Outer glow/border
      ctx.strokeStyle = glowIntensity > 0
        ? `rgba(255, 255, 0, ${0.4 + glowIntensity * 0.6})`
        : 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner fill - transparent with subtle gradient
      const innerGradient = ctx.createRadialGradient(
        node.x - node.radius * 0.3,
        node.y - node.radius * 0.3,
        0,
        node.x,
        node.y,
        node.radius
      );

      if (glowIntensity > 0) {
        innerGradient.addColorStop(0, `rgba(255, 255, 0, ${glowIntensity * 0.3})`);
        innerGradient.addColorStop(1, `rgba(255, 255, 0, ${glowIntensity * 0.1})`);
      } else {
        innerGradient.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
        innerGradient.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
      }

      ctx.fillStyle = innerGradient;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fill();

      // Highlight effect (top-left shine for glass effect)
      const highlightGradient = ctx.createRadialGradient(
        node.x - node.radius * 0.4,
        node.y - node.radius * 0.4,
        0,
        node.x - node.radius * 0.4,
        node.y - node.radius * 0.4,
        node.radius * 0.6
      );
      highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
      highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = highlightGradient;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }, [graph]);

  // Animation loop
  useEffect(() => {
    const animate = () => {
      render();
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [render]);

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={600}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      className="border border-gray-800 cursor-move"
      style={{ display: 'block' }}
    />
  );
};

export default NetworkCanvas;
