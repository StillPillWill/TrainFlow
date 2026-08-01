// variable-resolver.ts — Resolve ${variable_name} references in node property values

interface Variable {
  name: string;
  value: string | number | boolean;
}

/**
 * Resolve variable references in a string value.
 * - If the entire string matches ${variable_name}, return the variable's typed value.
 * - If the string contains ${var} inline, interpolate (string replacement).
 * - If no variable match, return the original value.
 */
export function resolveVariables(
  text: string,
  variables: Variable[],
): any {
  if (typeof text !== 'string') return text;

  // Exact match: ${variable_name} — return typed value
  const exactMatch = text.match(/^\$\{(\w+)\}$/);
  if (exactMatch) {
    const v = variables.find((v) => v.name === exactMatch[1]);
    if (v !== undefined) return v.value;
  }

  // Inline interpolation: "lr_${phase}" or "batch_${size}"
  const hasRefs = /\$\{(\w+)\}/.test(text);
  if (hasRefs) {
    return text.replace(/\$\{(\w+)\}/g, (_match, varName) => {
      const v = variables.find((v) => v.name === varName);
      return v !== undefined ? String(v.value) : _match;
    });
  }

  return text;
}
