import { Type } from "@google/genai";

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY',
  GENERATING = 'GENERATING'
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface Enemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  width: number;
  height: number;
  dead: boolean;
  rotation: number;
}

export interface LevelData {
  id: string;
  name: string;
  grid: string[]; // Array of strings representing rows
  description?: string;
}

// Gemini Response Types
export const LevelSchema = {
  type: Type.OBJECT,
  properties: {
    levelName: { type: Type.STRING },
    grid: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "A list of 16 strings, each 28 chars long. Symbols: # (solid wall), . (air), ^ (moving enemy), @ (start), ! (goal), * (collectible). IMPORTANT: '@' and '!' must be far apart. Valid path must exist."
    },
    difficulty: { type: Type.STRING, description: "Easy, Medium, Hard" }
  },
  required: ["levelName", "grid"]
};