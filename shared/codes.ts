/**
 * What a scanner can read as the same code: capitals do not count, and the same 12-digit American code
 * is also read as 13 digits with a zero in front.
 */
export const codeKey = (text: string) => {
  const code = text.trim().toLowerCase();
  return /^0\d{12}$/.test(code) ? code.slice(1) : code;
};
/** Every way of writing the code, to look for it in the database, where capitals do not count either. */
export const sameCodes = (text: string): [string, string] => {
  const key = codeKey(text);
  return [key, /^\d{12}$/.test(key) ? `0${key}` : key];
};
