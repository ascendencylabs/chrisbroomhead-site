// Typographic quotes for text that is set in serif. Straight quotes become curly.
export const smartQuotes = (text: string): string =>
  text
    .replace(/(^|[\s([\u2014\u2013-])"/g, '$1\u201c')
    .replace(/"/g, '\u201d')
    .replace(/(^|[\s([\u2014\u2013-])'/g, '$1\u2018')
    .replace(/'/g, '\u2019');
