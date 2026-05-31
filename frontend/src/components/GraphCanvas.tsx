import { useEffect, useRef, useCallback } from 'react';
import ForceGraph3D from '3d-force-graph';
import * as THREE from 'three';
import type { ForceGraphData, GraphNode } from '../types/graph';

// ── Space color palette ──────────────────────────────────────────
const SPACE_COLORS: Record<string, string> = {
  person:   '#6ec6ff',
  skill:    '#80deea',
  company:  '#ffe082',
  concept:  '#ce93d8',
  tool:     '#80cbc4',
  date:     '#b0bec5',
  location: '#fff59d',
  other:    '#90a4ae',
};

interface GraphCanvasProps {
  data: ForceGraphData | null;
  onNodeClick: (node: GraphNode) => void;
  selectedNode: GraphNode | null;
  highlightedNodes: Set<string>;
  highlightedPath: Set<string>;
  anomalyIds: Set<string>;
}

export function GraphCanvas({
  data,
  onNodeClick,
  selectedNode,
  highlightedNodes,
  highlightedPath,
  anomalyIds,
}: GraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<any>(null);
  const animFrameRef = useRef<number | undefined>(undefined);

  // Keep latest callbacks in refs so the init effect doesn't re-run
  const onNodeClickRef = useRef(onNodeClick);
  onNodeClickRef.current = onNodeClick;
  const selectedNodeRef = useRef(selectedNode);
  selectedNodeRef.current = selectedNode;
  const highlightedNodesRef = useRef(highlightedNodes);
  highlightedNodesRef.current = highlightedNodes;
  const highlightedPathRef = useRef(highlightedPath);
  highlightedPathRef.current = highlightedPath;
  const anomalyIdsRef = useRef(anomalyIds);
  anomalyIdsRef.current = anomalyIds;

  // ── Build a single node Three.js object ─────────────────────
  const buildNodeObject = useCallback((node: any): THREE.Object3D => {
    const group = new THREE.Group();
    const type: string = node.type || 'other';
    const color = SPACE_COLORS[type] || SPACE_COLORS.other;

    const sel = selectedNodeRef.current;
    const isSelected = sel?.id === node.id;
    const isHighlighted = highlightedNodesRef.current.has(node.id) || highlightedPathRef.current.has(node.id);
    const dimmed = sel && !isHighlighted && !isSelected;
    const opacity = dimmed ? 0.15 : 1.0;

    // Size by type
    let r = 3;
    if (type === 'person')   r = 5;
    if (type === 'company')  r = 4.5;
    if (type === 'concept')  r = 3.5;
    if (type === 'skill')    r = 3;
    if (type === 'tool')     r = 2.8;

    const w = node.weight || 0.1;
    r *= (0.8 + w * 0.5);
    r = Math.max(2, Math.min(7, r));

    // Core sphere
    const geo = new THREE.SphereGeometry(r, 20, 20);
    const mat = new THREE.MeshPhongMaterial({
      color: new THREE.Color(isSelected ? '#ffffff' : color),
      transparent: true,
      opacity,
      shininess: 60,
    });
    const sphere = new THREE.Mesh(geo, mat);
    group.add(sphere);

    // Company star: subtle point light
    if (type === 'company' && !dimmed) {
      const pl = new THREE.PointLight(new THREE.Color(color), 0.4, 35);
      group.add(pl);
    }

    // Person: thin orbital ring
    if (type === 'person' && !dimmed) {
      const ringGeo = new THREE.TorusGeometry(r * 1.6, 0.15, 16, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 0.2,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.4;
      ring.rotation.y = Math.PI * 0.15;
      group.add(ring);
    }

    // Anomaly pulse ring
    if (anomalyIdsRef.current.has(node.id) && !dimmed) {
      const aGeo = new THREE.TorusGeometry(r * 2, 0.3, 16, 48);
      const aMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ff5252'),
        transparent: true,
        opacity: 0.45,
      });
      const aRing = new THREE.Mesh(aGeo, aMat);
      group.add(aRing);
    }

    return group;
  }, []);

  // ── Initialize ForceGraph3D when container is available ──────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // If already initialized, skip
    if (graphRef.current) return;

    const w = el.clientWidth || 800;
    const h = el.clientHeight || 600;

    console.log('[GraphCanvas] Init — container size:', w, 'x', h);

    const fg = (ForceGraph3D as any)()(el)
      .width(w)
      .height(h)
      .backgroundColor('#000005')
      .showNavInfo(false)
      .nodeRelSize(1)
      .nodeVal(() => 1)
      .nodeLabel((n: any) => n.label || n.id || '')
      .linkOpacity(0.35)
      .linkWidth(0.4)
      .linkColor(() => '#1a3a5a')
      .onNodeClick((n: any) => {
        onNodeClickRef.current(n as GraphNode);
        
        // Robust zoom logic to prevent camera flipping
        const distance = 80;
        // Add tiny epsilon to prevent division by zero if node is at exact origin
        const nx = n.x || 0.001, ny = n.y || 0.001, nz = n.z || 0.001; 
        const distRatio = 1 + distance / Math.hypot(nx, ny, nz);
        
        fg.cameraPosition(
          { x: nx * distRatio, y: ny * distRatio, z: nz * distRatio }, // New camera position
          { x: nx, y: ny, z: nz }, // Look at the node
          1000 // Smooth 1-second transition
        );
      })
      .onNodeHover((n: any) => {
        if (el) el.style.cursor = n ? 'pointer' : 'default';
      })
      .nodeThreeObject((node: any) => {
        try {
          return buildNodeObject(node);
        } catch (err) {
          console.warn('[GraphCanvas] nodeThreeObject error:', err);
          // Fallback: plain sphere
          const geo = new THREE.SphereGeometry(4, 16, 16);
          const mat = new THREE.MeshBasicMaterial({ color: 0x00d4ff });
          return new THREE.Mesh(geo, mat);
        }
      })
      .nodeThreeObjectExtend(false);

    graphRef.current = fg;

    // Scene lighting
    const scene = fg.scene();
    const existingLights = scene.children.filter((c: any) => c.isLight);
    existingLights.forEach((l: any) => scene.remove(l));

    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const d1 = new THREE.DirectionalLight(0xffffff, 0.6);
    d1.position.set(300, 300, 300);
    scene.add(d1);
    const d2 = new THREE.DirectionalLight(0x4fc3f7, 0.25);
    d2.position.set(-200, -100, -200);
    scene.add(d2);

    // Starfield
    const starCount = 8000;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3]     = (Math.random() - 0.5) * 4000;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 4000;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 4000;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.0,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.renderOrder = -1;
    scene.add(stars);

    // Nebula dust clouds (subtle colored particle clusters)
    const nebulaMeshes: THREE.Points[] = [];
    const addNebula = (color: number, count: number, spread: number, cx: number, cy: number, cz: number) => {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3]     = cx + (Math.random() - 0.5) * spread;
        pos[i * 3 + 1] = cy + (Math.random() - 0.5) * spread;
        pos[i * 3 + 2] = cz + (Math.random() - 0.5) * spread;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color, size: 4.5, transparent: true, opacity: 0.15, sizeAttenuation: true,
      });
      const p = new THREE.Points(geo, mat);
      p.renderOrder = -1;
      scene.add(p);
      nebulaMeshes.push(p);
    };
    addNebula(0x4fc3f7, 800, 600, -200, 100, -300); // cyan nebula
    addNebula(0xce93d8, 600, 500, 250, -80, 200);   // purple nebula
    addNebula(0xffe082, 400, 400, 0, 200, -100);    // gold nebula

    // Slow star drift
    const animate = () => {
      stars.rotation.y += 0.00008;
      stars.rotation.x += 0.00003;
      nebulaMeshes.forEach((mesh, i) => {
        mesh.rotation.y += (i % 2 === 0 ? 0.00005 : -0.00004);
        mesh.rotation.z += 0.00002;
      });
      animFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    // Camera
    fg.cameraPosition({ x: 0, y: 0, z: 500 });

    // Debug output
    console.log('[GraphCanvas] graph instance:', fg);
    console.log('[GraphCanvas] scene:', fg.scene());
    console.log('[GraphCanvas] camera:', fg.camera());
    console.log('[GraphCanvas] renderer:', fg.renderer());

    // Resize handler
    const onResize = () => {
      if (!el) return;
      fg.width(el.clientWidth || 800);
      fg.height(el.clientHeight || 600);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (fg._destructor) fg._destructor();
      if (el) el.innerHTML = '';
      graphRef.current = null;
    };
  }, [data, buildNodeObject]); // Re-run when data changes from null to non-null

  // ── Feed data to graph when it changes ──────────────────────
  useEffect(() => {
    const fg = graphRef.current;
    if (!fg || !data || data.nodes.length === 0) return;

    console.log('[GraphCanvas] Feeding data:', data.nodes.length, 'nodes,', data.links.length, 'links');

    // Re-configure node appearance
    fg.nodeThreeObject((node: any) => {
      try {
        return buildNodeObject(node);
      } catch {
        const geo = new THREE.SphereGeometry(4, 16, 16);
        const mat = new THREE.MeshBasicMaterial({ color: 0x00d4ff });
        return new THREE.Mesh(geo, mat);
      }
    });

    // Edges
    fg.linkColor((link: any) => {
      const s = link.source?.id || link.source;
      const t = link.target?.id || link.target;
      if (highlightedPath.has(s) && highlightedPath.has(t)) return '#4fc3f7';
      return '#1a3050';
    });
    fg.linkWidth((link: any) => {
      const s = link.source?.id || link.source;
      const t = link.target?.id || link.target;
      if (highlightedPath.has(s) && highlightedPath.has(t)) return 1.5;
      return 0.4;
    });
    fg.linkOpacity(0.35);

    // Feed data — this is the key call
    fg.graphData(data);

    // Zoom camera to see the graph after data loads
    setTimeout(() => {
      fg.cameraPosition({ x: 0, y: 0, z: 400 }, undefined, 2000);
    }, 500);

  }, [data, selectedNode, highlightedNodes, highlightedPath, anomalyIds, buildNodeObject]);

  // ── Empty state — no data yet ───────────────────────────────
  if (!data || data.nodes.length === 0) {
    return (
      <div className="flex-1 bg-bg relative overflow-hidden flex flex-col items-center justify-center">
        <div className="absolute inset-0 nd-scanline opacity-50"></div>
        <div className="absolute inset-0 flex items-center justify-center opacity-10 filter blur-[8px] pointer-events-none">
          <div className="w-[400px] h-[400px] rounded-full border-[10px] border-dashed border-text-muted"></div>
          <div className="absolute w-[200px] h-[200px] rounded-full border-[6px] border-dashed border-accent"></div>
        </div>
        <div className="z-10 text-center relative">
          <div className="text-4xl text-accent mb-6 animate-pulse font-heading tracking-widest">⎈</div>
          <h2 className="text-xl font-heading font-bold text-text-primary mb-2 tracking-widest">
            AWAITING INTEL
          </h2>
          <p className="text-xs text-text-muted font-mono tracking-widest">
            UPLOAD A FILE TO BEGIN INVESTIGATION
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 bg-bg relative overflow-hidden"
      style={{ width: '100%', height: '100%', minHeight: '400px' }}
    >
      <div
        ref={containerRef}
        style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
      />
    </div>
  );
}
