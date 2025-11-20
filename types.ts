export enum IconFormat {
  PNG = 'PNG',
  JPEG = 'JPEG',
  SVG = 'SVG'
}

export enum IconSize {
  S16 = '16x16',
  S24 = '24x24',
  S32 = '32x32',
  S48 = '48x48',
  S64 = '64x64',
  S128 = '128x128', // Added for higher quality base before downscaling
  S256 = '256x256',
  S512 = '512x512'
}

export interface GeneratedIcon {
  data: string; // Base64 string or SVG string
  format: IconFormat;
  originalPrompt: string;
  timestamp: number;
}

export interface GenerationConfig {
  prompt: string;
  format: IconFormat;
  size: IconSize;
}