/**
 * Licensed Arabic fonts — bundled locally via @fontsource (no network at render).
 * All families are SIL Open Font License 1.1 (see node_modules/@fontsource/<pkg>/LICENSE).
 *
 * Cairo            — display / headlines / kinetic type (OFL-1.1)
 * IBM Plex Sans Arabic — captions / lower thirds / UI (OFL-1.1)
 * Amiri            — editorial pull quotes / narration cards, Naskh (OFL-1.1)
 * Noto Kufi Arabic — identity mark / slogan / geometric accents (OFL-1.1)
 */
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/800.css';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import '@fontsource/noto-kufi-arabic/500.css';
import '@fontsource/noto-kufi-arabic/700.css';

export const FONT_FACES: Array<{ family: string; weight: number }> = [
  { family: 'Cairo', weight: 600 },
  { family: 'Cairo', weight: 700 },
  { family: 'Cairo', weight: 800 },
  { family: 'IBM Plex Sans Arabic', weight: 400 },
  { family: 'IBM Plex Sans Arabic', weight: 500 },
  { family: 'IBM Plex Sans Arabic', weight: 600 },
  { family: 'Amiri', weight: 400 },
  { family: 'Amiri', weight: 700 },
  { family: 'Noto Kufi Arabic', weight: 500 },
  { family: 'Noto Kufi Arabic', weight: 700 },
];
