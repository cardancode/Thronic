import { LevelData } from './types';

// Physics
export const TILE_SIZE = 40;
export const GRAVITY = 0.85; 
export const FRICTION = 0.85; 
export const MOVE_SPEED = 1.2;
export const MAX_SPEED = 8;
export const JUMP_FORCE = -16.5; 
export const DOUBLE_JUMP_FORCE = -12.0; 
export const WALL_JUMP_FORCE = { x: 8.5, y: -15 }; 
export const WALL_SLIDE_SPEED = 3.0;
export const ENEMY_SPEED = 2.0; // Velocità di pattugliamento dei nemici

// Input Tolerance (Frames at 60fps)
export const COYOTE_TIME = 8; 
export const JUMP_BUFFER = 6; 

// Colors
export const COLORS = {
  PLAYER: '#0ea5e9', // sky-500
  PLAYER_TRAIL: 'rgba(14, 165, 233, 0.3)',
  WALL: '#0f172a', // slate-900
  WALL_BORDER: '#0284c7', // sky-600
  SPIKE: '#ef4444', // red-500 (Used for enemies now)
  GOAL: '#84cc16', // lime-500
  COLLECTIBLE: '#facc15', // yellow-400
  BACKGROUND: '#020617', // slate-950
  PARTICLE_JUMP: '#e0f2fe',
  PARTICLE_DOUBLE_JUMP: '#a855f7', 
  PARTICLE_DEATH: '#ef4444',
  PARTICLE_GOAL: '#bef264',
  PARTICLE_COLLECT: '#fde047',
  PARTICLE_ENEMY_DEATH: '#f97316' // Orange for enemy explosion
};

// Controls
export const KEYS = {
  LEFT: ['ArrowLeft', 'a', 'A'],
  RIGHT: ['ArrowRight', 'd', 'D'],
  JUMP: ['ArrowUp', 'w', 'W', ' '],
  DOWN: ['ArrowDown', 's', 'S']
};

export const DEFAULT_LEVELS: LevelData[] = [
  {
    id: 'lvl_1',
    name: 'Initiation',
    grid: [
      "############################",
      "#@................*........#",
      "#####.^.....*....###...^...#",
      "#..........***.............#",
      "#.......#######.......^....#",
      "#...^...#.....#....#####...#",
      "#...*...#..*..#.^..........#",
      "#..######..#..#............#",
      "#..........#..#...#.....!###",
      "#.^........#..#...#######...",
      "#########..#..#............#",
      "#.^........#..#....*...^...#",
      "#...#####..#..#...^^^......#",
      "#...#####..#..#...###......#",
      "############################"
    ]
  },
  {
    id: 'lvl_2',
    name: 'Velocity',
    grid: [
      "############################",
      "#@.^........*.......*...^..#",
      "####.......................#",
      "#............^.............#",
      "#.......#...*.......^......#",
      "#.^.....#......#...*.......#",
      "#.......#......#........^..#",
      "######..#......#....########",
      "#.......#.^....#...........#",
      "#...*...#......#....*......#",
      "#...#####...^..######...^..#",
      "#...........#..............#",
      "#.^.........#............!.#",
      "######......#.......########",
      "############################"
    ]
  },
  {
    id: 'lvl_3',
    name: 'Neon Ascent',
    grid: [
      "############################",
      "#@................^.....^..#",
      "#####..*.............*.....#",
      "#...#......*...............#",
      "#...#...#####..............#",
      "#.^.#...#...#...*......^...#",
      "#...#...#...#...#####......#",
      "#...#...#...#...#.......^..#",
      "#.*.#...#.*.#...#...########",
      "#...#...#...#...#..........#",
      "#...*...#.^.#...#...*...^..#",
      "#.......#...#...#..........#",
      "#########.###...#.........!#",
      "#.....^.........#....#######",
      "############################"
    ]
  }
];