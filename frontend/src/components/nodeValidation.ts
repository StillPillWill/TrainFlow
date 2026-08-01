/**
 * TrainFlow Node Code Validation
 * Checks Python code for required class attributes before allowing save.
 */

export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Validate Python code for a TrainFlow custom node.
 * Checks for required class attributes and method definitions.
 */
export function validateNodeCode(code: string): ValidationError[] {
  const errors: ValidationError[] = [];
  const trimmed = code.trim();

  if (!trimmed) {
    return [
      { field: 'INPUT_TYPES', message: 'Missing INPUT_TYPES class attribute' },
      { field: 'RETURN_TYPES', message: 'Missing RETURN_TYPES class attribute' },
      { field: 'FUNCTION', message: 'Missing FUNCTION class attribute' },
      { field: 'CATEGORY', message: 'Missing CATEGORY class attribute' },
      { field: 'execute method', message: 'Missing execute or run method' },
    ];
  }

  // Check required class attributes: ATTR_NAME = (with optional value)
  const requiredAttrs = [
    { name: 'INPUT_TYPES', message: 'Missing INPUT_TYPES class attribute' },
    { name: 'RETURN_TYPES', message: 'Missing RETURN_TYPES class attribute' },
    { name: 'FUNCTION', message: 'Missing FUNCTION class attribute' },
    { name: 'CATEGORY', message: 'Missing CATEGORY class attribute' },
  ];

  for (const attr of requiredAttrs) {
    const pattern = new RegExp(`\\b${attr.name}\\s*=`);
    if (!pattern.test(trimmed)) {
      errors.push({ field: attr.name, message: attr.message });
    }
  }

  // Check for a method matching the FUNCTION value
  // First find FUNCTION = "..."
  const funcMatch = trimmed.match(/\bFUNCTION\s*=\s*["']([^"']+)["']/);
  const funcName = funcMatch ? funcMatch[1] : null;

  if (funcName) {
    // Check that def <funcName>( exists
    const methodPattern = new RegExp(`\\bdef\\s+${funcName}\\s*\\(`);
    if (!methodPattern.test(trimmed)) {
      errors.push({
        field: `${funcName} method`,
        message: `Missing ${funcName} method (FUNCTION = "${funcName}")`,
      });
    }
  } else {
    // FUNCTION is missing (already flagged above), check for fallback methods
    const hasExecute = /\bdef\s+execute\s*\(/.test(trimmed);
    const hasRun = /\bdef\s+run\s*\(/.test(trimmed);
    if (!hasExecute && !hasRun) {
      errors.push({
        field: 'execute method',
        message: 'Missing execute or run method',
      });
    }
  }

  return errors;
}
