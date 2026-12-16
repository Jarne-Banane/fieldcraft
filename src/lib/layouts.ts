// Optional staging in metres, relative to the grounded GLB. Never included in
// part selection, engineering checks, downloads or material estimates.
export type Placement = [x: number, y: number, z: number, rotation?: number];
export interface Layout {
  bed?: Placement;
  kitchen?: Placement;
  dining?: Placement;
  lounge?: Placement;
  single?: boolean;
}
export const layouts: Record<string, Layout> = {
  "desert-micro-shelter": { bed: [-0.62, 0.66, 0], single: true },
  "mccoys-hack-12x16-dry-cabin": {
    bed: [-0.82, 0.71, 1.16],
    kitchen: [1.33, 0.71, 0.12, 1],
  },
  "two-story-micro-cabin-12x16": {
    kitchen: [1.32, 0.71, 1, 1],
    dining: [-0.65, 0.71, 0.6],
    lounge: [0, 0.71, -1.68, 2],
  },
  "cielo-vista-16x32-cabin": {
    bed: [-1.34, 0.66, 3.45],
    kitchen: [1.92, 0.66, 1.82, 1],
    dining: [-0.3, 0.66, 0],
    lounge: [1.67, 0.66, -2.88, 1],
  },
  "bigbend-24x32-hacienda": {
    dining: [0, 1.02, -1.8],
    lounge: [3.98, 1.02, -1.66, 1],
  },
  "bigbend-24x32-pueblo-hacienda": {
    dining: [0.2, 0.46, -1.8],
    lounge: [4, 0.46, -1.68, 1],
  },
  "chihuahuan-12x24-outpost": {
    bed: [-2.65, 1.07, 1.12],
    kitchen: [0.25, 1.07, 2.24],
    lounge: [2.76, 1.07, 1.15, 1],
  },
  "terlingua-courtyard-tower": {
    dining: [-0.7, 0.37, -2.44],
    lounge: [-3.48, 0.37, -2.4, -1],
  },
  "fibonacci-spiral-dome": {
    bed: [-1.67, 0.64, 0.68, -1],
    dining: [0.54, 0.64, -0.8],
    kitchen: [1.28, 0.64, 2.28],
  },
  "ocotillo-24-hyperboloid": {
    dining: [0, 0.55, -0.3],
    lounge: [0, 0.55, 1.92],
  },
  "terlingua-20ft-glass-dormer-tipi": {
    bed: [-1.25, 0.1, 0.06, -1],
    lounge: [0.48, 0.1, 1.78],
  },
  "two-tier-central-cube-tipi": {
    bed: [0, 3.06, 0],
    single: true,
    dining: [0, 0.1, 0.16],
  },
};

export function hasStaging(slug: string) {
  return Object.hasOwn(layouts, slug);
}
