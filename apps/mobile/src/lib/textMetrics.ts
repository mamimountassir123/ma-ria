/** Hauteur de ligne adaptée à une taille de police : un grand titre (ex. « موجة » en 32) n'est plus coupé en haut.
 *  16 → 23 et 14 → 20 (valeurs par défaut de Txt / Muted). */
export const lineHeightFor = (fontSize: number) => Math.ceil(fontSize * 1.42);
