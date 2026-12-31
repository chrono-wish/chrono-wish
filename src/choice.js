export const OPTIONS = ['sequel', 'remake', 'remaster', 'new', 'anything'];
export const CROSS = ['yes', 'no', 'unplayed'];
export const LOOKS = ['2d', 'hd2d', '3d', 'any'];
export const LANGS = ['es', 'en', 'ja'];

/** Turns the form into a valid choice, or returns null. */
export function readChoice(data) {
  const wants = [...new Set(data.getAll('wants'))];
  const first = data.get('first');
  const cross = data.get('cross') || null;
  const look = data.get('look') || null;
  const lang = data.get('lang');
  if (!wants.length || !wants.every((o) => OPTIONS.includes(o))) return null;
  if (!wants.includes(first)) return null;
  if (cross !== null && !CROSS.includes(cross)) return null;
  // How the remake should look is only asked to people who ticked “remake”.
  if (look !== null && !(LOOKS.includes(look) && wants.includes('remake'))) return null;
  if (!LANGS.includes(lang)) return null;
  return { wants, first, cross, look, lang };
}
