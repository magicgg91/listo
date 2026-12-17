// Couper un texte trop long sans casser un caractère.
//
// String.slice compte en « unités » JavaScript : un emoji (😀) en prend deux,
// un emoji composé (👨‍👩‍👧, 🇫🇷, 👍🏽) bien plus. Couper au milieu laisse un
// morceau d'emoji, que le téléphone affiche comme un carré ou un « ? ».
// Ici, on coupe entre deux caractères tels qu'on les voit à l'écran
// (« graphèmes ») : un emoji entier reste, ou part entier.

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

// Le texte, gardé tant qu'il tient dans `max` unités (la même mesure que
// String.length, donc les mêmes limites qu'avant)
export function cutText(value, max) {
  const text = String(value);
  if (text.length <= max) return text;
  let out = '';
  for (const { segment } of graphemes.segment(text)) {
    if (out.length + segment.length > max) break;
    out += segment;
  }
  return out;
}
