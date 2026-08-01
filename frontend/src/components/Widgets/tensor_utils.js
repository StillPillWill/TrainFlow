/**
 * tensor_utils.js — Tensor data validation and formatting utilities
 * Used by TensorInspector.jsx for displaying tensor pin metadata.
 * Canonical version: synced from root compiler output.
 */

/**
 * Validate that pinData contains the expected tensor metadata fields.
 * @param {object} pinData - The pin data object to validate
 * @returns {boolean} true if pinData has the required shape
 */
export function validate_pin_data(pinData) {
  if (!pinData || typeof pinData !== 'object') return false;
  if (typeof pinData.dtype !== 'string') return false;
  const hasShape = Array.isArray(pinData.shape);
  const hasMemory = typeof pinData.memory === 'number';
  const hasSamples = Array.isArray(pinData.samples);
  return hasShape || hasMemory || hasSamples;
}

/**
 * Format a tensor shape array into a human-readable string.
 * @param {number[]} shape - e.g. [3, 224, 224]
 * @returns {string} e.g. "[3, 224, 224]"
 */
export function format_shape(shape) {
  if (!Array.isArray(shape) || shape.length === 0) return 'scalar';
  return '[' + shape.join(', ') + ']';
}

/**
 * Format a memory size in bytes into a human-readable string.
 * @param {number} bytes - memory in bytes
 * @returns {string} e.g. "1.5 MB"
 */
export function format_memory(bytes) {
  if (typeof bytes !== 'number' || isNaN(bytes)) return 'N/A';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}

/**
 * Format tensor sample values into displayable strings.
 * @param {Array} samples - array of sample values
 * @returns {string[]} formatted string representations
 */
export function format_samples(samples) {
  if (!Array.isArray(samples) || samples.length === 0) return ['no samples'];
  return samples.map(s => {
    if (s === null || s === undefined) return 'null';
    if (typeof s === 'number') {
      return Number.isInteger(s) ? String(s) : s.toFixed(4);
    }
    return String(s);
  });
}
