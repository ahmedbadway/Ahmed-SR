// A counted noun in the active language ("11 sites", "11 موقع"). Arabic has
// six plural forms (Intl picks one), so every counted noun comes from its own
// keys (`<key>.zero` ... `<key>.other`) instead of a fixed "{count} sites".
export function counted(t, lang, key, count) {
  return t(`${key}.${new Intl.PluralRules(lang).select(count)}`).replace('{count}', count);
}
