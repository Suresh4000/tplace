export function containsPattern(term: string) {
  // Escape LIKE metacharacters and quote the value for PostgREST's OR grammar.
  const literal = term.replace(/[\\%_*]/g, "\\$&");
  return JSON.stringify(`%${literal}%`);
}
