import * as THREE from "three";

interface HairNode {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  restX: number;
  restY: number;
  pinned: boolean;
}

interface HairStrand {
  nodes: HairNode[];
  origin: THREE.Vector2;
  segmentLength: number;
  stiffness: number;
  windPhase: number;
  windSpeed: number;
  windStrength: number;
  gravity: number;
  damping: number;
}

/**
 * 12 independent Verlet physics hair-strand chains mapped across the crown,
 * bangs, and sides of the character's hair in normalized UV coordinates.
 */
const STRAND_CONFIGS = [
  // Left side & temple locks
  { rootX: 0.365, rootY: 0.675, dirX: -0.022, dirY: -0.015, phase: 0.2, speed: 0.92, strength: 0.016, stiff: 0.24 },
  { rootX: 0.388, rootY: 0.725, dirX: -0.018, dirY: 0.010, phase: 1.1, speed: 1.08, strength: 0.018, stiff: 0.22 },
  { rootX: 0.415, rootY: 0.775, dirX: -0.012, dirY: 0.016, phase: 2.0, speed: 0.85, strength: 0.020, stiff: 0.20 },
  // Front messy bangs hanging slightly over forehead
  { rootX: 0.448, rootY: 0.745, dirX: -0.008, dirY: -0.024, phase: 2.8, speed: 1.15, strength: 0.017, stiff: 0.25 },
  { rootX: 0.485, rootY: 0.760, dirX: 0.004, dirY: -0.026, phase: 3.7, speed: 1.02, strength: 0.018, stiff: 0.24 },
  { rootX: 0.525, rootY: 0.752, dirX: 0.010, dirY: -0.022, phase: 4.5, speed: 1.18, strength: 0.016, stiff: 0.26 },
  // Crown & top curls
  { rootX: 0.465, rootY: 0.825, dirX: -0.005, dirY: 0.018, phase: 0.8, speed: 0.78, strength: 0.021, stiff: 0.19 },
  { rootX: 0.515, rootY: 0.835, dirX: 0.008, dirY: 0.017, phase: 1.9, speed: 0.88, strength: 0.022, stiff: 0.19 },
  { rootX: 0.562, rootY: 0.805, dirX: 0.015, dirY: 0.014, phase: 2.6, speed: 0.96, strength: 0.020, stiff: 0.21 },
  // Right side & outer wisps
  { rootX: 0.595, rootY: 0.755, dirX: 0.019, dirY: 0.008, phase: 3.4, speed: 1.10, strength: 0.019, stiff: 0.22 },
  { rootX: 0.622, rootY: 0.705, dirX: 0.022, dirY: -0.012, phase: 4.9, speed: 1.04, strength: 0.017, stiff: 0.24 },
  { rootX: 0.545, rootY: 0.695, dirX: 0.014, dirY: -0.020, phase: 5.6, speed: 1.22, strength: 0.015, stiff: 0.26 },
] as const;

export const HAIR_STRAND_COUNT = STRAND_CONFIGS.length;

export class VerletHairSystem {
  private strands: HairStrand[] = [];
  private prevHeadOffset = new THREE.Vector2(0, 0);

  public readonly origins: THREE.Vector2[] = [];
  public readonly displacements: THREE.Vector2[] = [];

  constructor() {
    for (const cfg of STRAND_CONFIGS) {
      const nodes: HairNode[] = [];
      const nodeCount = 4;
      const segLen = Math.hypot(cfg.dirX, cfg.dirY);

      for (let i = 0; i < nodeCount; i++) {
        const t = i / (nodeCount - 1);
        const x = cfg.rootX + cfg.dirX * t * 2.2;
        const y = cfg.rootY + cfg.dirY * t * 2.2;
        nodes.push({
          x,
          y,
          oldX: x,
          oldY: y,
          restX: x,
          restY: y,
          pinned: i === 0,
        });
      }

      this.strands.push({
        nodes,
        origin: new THREE.Vector2(cfg.rootX + cfg.dirX * 1.1, cfg.rootY + cfg.dirY * 1.1),
        segmentLength: segLen * (2.2 / (nodeCount - 1)),
        stiffness: cfg.stiff,
        windPhase: cfg.phase,
        windSpeed: cfg.speed,
        windStrength: cfg.strength,
        gravity: -0.00018,
        damping: 0.91,
      });

      this.origins.push(new THREE.Vector2(cfg.rootX + cfg.dirX * 1.1, cfg.rootY + cfg.dirY * 1.1));
      this.displacements.push(new THREE.Vector2(0, 0));
    }
  }

  /**
   * Advances Verlet integration, spring restoring forces, subtle cosmic wind,
   * head inertia coupling, and distance constraints.
   */
  public step(dt: number, elapsed: number, headOffsetX: number, headOffsetY: number) {
    const safeDt = Math.min(Math.max(dt, 0.004), 0.033);
    const dtScale = safeDt * 60;

    // Head velocity imparts natural inertial lag onto hair tips
    const headVelX = (headOffsetX - this.prevHeadOffset.x) / Math.max(safeDt, 0.008);
    const headVelY = (headOffsetY - this.prevHeadOffset.y) / Math.max(safeDt, 0.008);
    this.prevHeadOffset.set(headOffsetX, headOffsetY);

    for (let s = 0; s < this.strands.length; s++) {
      const strand = this.strands[s];
      const nodes = strand.nodes;

      // Multi-harmonic gentle cosmic breeze unique to each strand
      const gustA = Math.sin(elapsed * strand.windSpeed + strand.windPhase);
      const gustB = Math.cos(elapsed * (strand.windSpeed * 0.63) + strand.windPhase * 1.7);
      const gustC = Math.sin(elapsed * 0.37 + strand.windPhase * 2.3);
      const windX = (gustA * 0.6 + gustC * 0.4) * strand.windStrength * 0.035;
      const windY = (gustB * 0.55 + gustA * 0.25) * strand.windStrength * 0.025;

      // Pin root node to follow head subtly
      nodes[0].x = nodes[0].restX + headOffsetX * 0.65;
      nodes[0].y = nodes[0].restY + headOffsetY * 0.65;

      for (let i = 1; i < nodes.length; i++) {
        const node = nodes[i];
        const vx = (node.x - node.oldX) * strand.damping;
        const vy = (node.y - node.oldY) * strand.damping;

        node.oldX = node.x;
        node.oldY = node.y;

        // Spring pull back toward natural styled hair shape
        const springX = (node.restX + headOffsetX * 0.5 - node.x) * strand.stiffness;
        const springY = (node.restY + headOffsetY * 0.5 - node.y) * strand.stiffness;

        // Tip reacts more to wind and inertia than root
        const tipWeight = i / (nodes.length - 1);
        const inertiaX = -headVelX * 0.00018 * tipWeight;
        const inertiaY = -headVelY * 0.00018 * tipWeight;

        node.x += vx + (springX + windX * tipWeight + inertiaX) * dtScale;
        node.y += vy + (springY + windY * tipWeight + strand.gravity + inertiaY) * dtScale;
      }

      // Distance constraint relaxation (3 iterations for silky inextensible lock feel)
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < nodes.length - 1; i++) {
          const a = nodes[i];
          const b = nodes[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.0001;
          const diff = (dist - strand.segmentLength) / dist;

          if (a.pinned) {
            b.x -= dx * diff;
            b.y -= dy * diff;
          } else {
            a.x += dx * diff * 0.45;
            a.y += dy * diff * 0.45;
            b.x -= dx * diff * 0.55;
            b.y -= dy * diff * 0.55;
          }
        }
      }

      // Weighted average of mid + tip displacement in UV space
      const mid = nodes[2];
      const tip = nodes[3];
      const dispX =
        ((mid.x - mid.restX) * 0.45 + (tip.x - tip.restX) * 0.55) * 0.85;
      const dispY =
        ((mid.y - mid.restY) * 0.45 + (tip.y - tip.restY) * 0.55) * 0.85;

      this.displacements[s].set(
        THREE.MathUtils.clamp(dispX, -0.016, 0.016),
        THREE.MathUtils.clamp(dispY, -0.014, 0.014)
      );
    }
  }
}
