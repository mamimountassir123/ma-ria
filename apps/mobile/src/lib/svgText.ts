/**
 * Textes des schémas (RigDiagram) posés AU-DESSUS du dessin SVG, en texte normal de l'app.
 * Pourquoi : sur Android/iOS, react-native-svg dessine le texte lettre par lettre et casse la liaison
 * des lettres arabes (lettres séparées / à l'envers). Le texte natif de l'app gère bien l'arabe.
 * Ce module convertit une position SVG (x, ligne de base y, ancrage) en boîte à l'écran. Pur, testé.
 */
export type Anchor = 'start' | 'middle' | 'end';
export type SvgTextItem = { x: number; y: number; text: string; fontSize: number; bold?: boolean; color: string; anchor: Anchor };
export type TextBox = { left: number; top: number; width: number; fontSize: number; lineHeight: number; textAlign: 'left' | 'center' | 'right' };

export const LINE_RATIO = 1.35;

/** `viewW` : largeur du viewBox ; `scale` : largeur affichée / viewW. */
export function textBox(it: SvgTextItem, viewW: number, scale: number): TextBox {
  const fs = it.fontSize;
  const lh = fs * LINE_RATIO;
  // y est la ligne de base : le haut de la ligne est environ une taille de police plus haut.
  const top = it.y - fs;
  let left: number; let width: number; let textAlign: TextBox['textAlign'];
  if (it.anchor === 'end') { width = Math.max(20, it.x - 2); left = it.x - width; textAlign = 'right'; }
  else if (it.anchor === 'middle') { const half = Math.max(10, Math.min(it.x, viewW - it.x)); width = half * 2; left = it.x - half; textAlign = 'center'; }
  else { left = it.x; width = Math.max(20, viewW - it.x - 2); textAlign = 'left'; }
  return { left: left * scale, top: top * scale, width: width * scale, fontSize: fs * scale, lineHeight: lh * scale, textAlign };
}

/** Texte d'enfants React simples (chaînes, nombres, tableaux) → une chaîne. */
export function flatText(children: unknown): string {
  if (children === null || children === undefined || typeof children === 'boolean') return '';
  if (Array.isArray(children)) return children.map(flatText).join('');
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  return '';
}

