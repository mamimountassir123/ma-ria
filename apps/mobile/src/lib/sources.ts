/**
 * Sources affichées à la demande (choix du propriétaire, 06/12/2026) : les écrans ne montrent plus
 * leurs sources partout, seulement un petit lien « 📚 Sources » qui ouvre la page /sources.
 * Le lien dépose ici la liste de l'écran d'où l'on vient ; la page /sources la lit.
 */
export type SourceItem = { title: string; url?: string | null; detail?: string | null };

let pending: SourceItem[] = [];

/** Une même source citée plusieurs fois n'apparaît qu'une fois (même titre et même lien). */
export function uniqueSources(items: SourceItem[]): SourceItem[] {
  const seen = new Set<string>();
  return items.filter((x) => {
    const k = `${x.title}|${x.url ?? ''}`;
    if (!x.title || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export const setPendingSources = (items: SourceItem[]) => { pending = uniqueSources(items); };
export const getPendingSources = () => pending;
