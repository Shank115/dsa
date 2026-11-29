// WhatsApp-style doodle wallpaper: hand-drawn cafe icons tiled faintly behind a screen.
// All doodles are original line art drawn here (no external assets).
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

const TILE = 280;

/** Each doodle is drawn in a 32×32 box; `x, y` = top-left in the tile, `r` = rotation, `s` = scale. */
const PLACEMENTS: { d: keyof typeof DOODLES; x: number; y: number; r: number; s: number }[] = [
  { d: 'cup', x: 14, y: 12, r: -12, s: 1.25 },
  { d: 'dice', x: 92, y: 26, r: 14, s: 1.0 },
  { d: 'controller', x: 168, y: 8, r: -8, s: 1.2 },
  { d: 'sparkle', x: 240, y: 46, r: 0, s: 0.7 },
  { d: 'croissant', x: 30, y: 92, r: 10, s: 1.2 },
  { d: 'heart', x: 116, y: 104, r: -14, s: 0.85 },
  { d: 'book', x: 190, y: 92, r: 8, s: 1.15 },
  { d: 'bean', x: 252, y: 128, r: 30, s: 0.75 },
  { d: 'paw', x: 6, y: 178, r: -18, s: 0.95 },
  { d: 'donut', x: 82, y: 176, r: 0, s: 1.1 },
  { d: 'note', x: 160, y: 182, r: 12, s: 0.95 },
  { d: 'leaf', x: 226, y: 198, r: -24, s: 1.0 },
  { d: 'bean', x: 58, y: 244, r: -20, s: 0.65 },
  { d: 'sparkle', x: 136, y: 250, r: 0, s: 0.55 },
];

function Doodle({ name, color }: { name: keyof typeof DOODLES; color: string }) {
  return <G stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" fill="none">{DOODLES[name](color)}</G>;
}

const DOODLES = {
  cup: () => (
    <>
      <Path d="M6 13h16v6a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z" />
      <Path d="M22 15h2a3 3 0 0 1 0 6h-2" />
      <Path d="M11 4c-1.5 2 1.5 3 0 6M16 4c-1.5 2 1.5 3 0 6" />
      <Path d="M4 29h20" />
    </>
  ),
  dice: (c: string) => (
    <>
      <Rect x={4} y={4} width={24} height={24} rx={6} />
      <Circle cx={10.5} cy={10.5} r={1.8} fill={c} />
      <Circle cx={16} cy={16} r={1.8} fill={c} />
      <Circle cx={21.5} cy={21.5} r={1.8} fill={c} />
    </>
  ),
  controller: (c: string) => (
    <>
      <Path d="M9 10h14a6 6 0 0 1 6 6v3a4 4 0 0 1-7 2.6L20 19h-8l-2 2.6A4 4 0 0 1 3 19v-3a6 6 0 0 1 6-6z" />
      <Path d="M9 13v6M6 16h6" />
      <Circle cx={21} cy={15} r={1.3} fill={c} />
      <Circle cx={24} cy={18} r={1.3} fill={c} />
    </>
  ),
  croissant: () => (
    <>
      <Path d="M3 21c2-8 7-12 13-12s11 4 13 12c-3-2-6-2-8 0-1-3-3-5-5-5s-4 2-5 5c-2-2-5-2-8 0z" />
      <Path d="M11 12l2 6M21 12l-2 6" />
    </>
  ),
  heart: () => <Path d="M16 27S5 20.5 5 13a6 6 0 0 1 11-3.3A6 6 0 0 1 27 13c0 7.5-11 14-11 14z" />,
  book: () => (
    <>
      <Path d="M16 8c-3-2-7-2-11-1v17c4-1 8-1 11 1 3-2 7-2 11-1V7c-4-1-8-1-11 1z" />
      <Path d="M16 8v17" />
    </>
  ),
  bean: () => (
    <>
      <Ellipse cx={16} cy={16} rx={8} ry={11} />
      <Path d="M16 5c-4 5 4 11 0 22" />
    </>
  ),
  sparkle: () => <Path d="M16 3l2.6 10.4L29 16l-10.4 2.6L16 29l-2.6-10.4L3 16l10.4-2.6z" />,
  paw: (c: string) => (
    <>
      <Path d="M16 17c-5 0-8 4-8 7.5 0 2 2 3.5 4 3l4-1 4 1c2 .5 4-1 4-3 0-3.5-3-7.5-8-7.5z" />
      <Ellipse cx={8} cy={12} rx={2.6} ry={3.2} fill={c} />
      <Ellipse cx={13} cy={7} rx={2.6} ry={3.2} fill={c} />
      <Ellipse cx={19} cy={7} rx={2.6} ry={3.2} fill={c} />
      <Ellipse cx={24} cy={12} rx={2.6} ry={3.2} fill={c} />
    </>
  ),
  donut: () => (
    <>
      <Circle cx={16} cy={16} r={12} />
      <Circle cx={16} cy={16} r={4} />
      <Path d="M9 10l2 1M21 8l1 2M23 19l2-1M10 21l1 2M15 25h2" />
    </>
  ),
  note: (c: string) => (
    <>
      <Path d="M12 23V8l14-3v15" />
      <Ellipse cx={9} cy={23.5} rx={3.5} ry={2.8} fill={c} />
      <Ellipse cx={23} cy={20.5} rx={3.5} ry={2.8} fill={c} />
    </>
  ),
  leaf: () => (
    <>
      <Path d="M5 27C5 15 13 5 27 5c0 14-10 22-22 22z" />
      <Path d="M5 27L19 13" />
    </>
  ),
};

/** Absolute-fill doodle wallpaper. Put it first inside a `flex: 1` container; content goes on top.
 *  Tiles are drawn explicitly (no SVG <Pattern>, which doesn't render reliably on iOS). */
export function DoodleBackground() {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const color = t.isDark ? '#F3CFAE' : '#D2773A'; // brownish orange
  const cols = Math.ceil(width / TILE) + 1;
  const rows = Math.ceil(height / TILE) + 1;
  const tiles: { x: number; y: number }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tiles.push({ x: c * TILE, y: r * TILE });
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: t.background }]} pointerEvents="none">
      <Svg width={width} height={height}>
        <G opacity={t.isDark ? 0.08 : 0.09}>
          {tiles.map((tile) =>
            PLACEMENTS.map((p, i) => (
              <G key={`${tile.x}-${tile.y}-${i}`} transform={`translate(${tile.x + p.x} ${tile.y + p.y}) rotate(${p.r} 16 16) scale(${p.s})`}>
                <Doodle name={p.d} color={color} />
              </G>
            )),
          )}
        </G>
      </Svg>
    </View>
  );
}
