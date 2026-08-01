/**
 * nodeDataBridge.ts — Utilities for syncing widget values between
 * LiteGraph nodes and the application state stores.
 *
 * Ensures that widget values are always persisted in node.properties
 * and restored correctly during deserialization.
 */

/**
 * Restores widget values from saved properties into a LiteGraph node.
 * After LiteGraph's configure() restores properties, widgets may still
 * show their default values. This function syncs widget display values
 * from properties back to the widgets.
 *
 * Call this after adding a node to the graph and configuring it with
 * saved data.
 *
 * @param node - The LiteGraph node instance
 * @param savedProperties - The properties map from the saved workflow
 */
export function restoreWidgetValues(
  node: any,
  savedProperties: Record<string, any>,
): void {
  if (!node || !savedProperties) return;

  // Ensure properties are up to date
  if (!node.properties) node.properties = {};
  Object.assign(node.properties, savedProperties);

  // Sync widget values from properties
  if (Array.isArray(node.widgets)) {
    for (const widget of node.widgets) {
      if (widget.name && widget.name in savedProperties) {
        const savedValue = savedProperties[widget.name];
        // Only update if the value actually differs
        if (widget.value !== savedValue) {
          widget.value = savedValue;
        }
      }
    }
  }
}

/**
 * Extracts current widget values from a LiteGraph node as a flat map.
 * Useful for serializing widget state that might not be in properties.
 *
 * @param node - The LiteGraph node instance
 * @returns A map of widget name → current value
 */
export function extractWidgetValues(node: any): Record<string, any> {
  const values: Record<string, any> = {};
  if (!node) return values;

  // Prefer properties (which widget callbacks write to)
  if (node.properties) {
    Object.assign(values, node.properties);
  }

  // Fallback: also check widgets array for any values not in properties
  if (Array.isArray(node.widgets)) {
    for (const widget of node.widgets) {
      if (widget.name && !(widget.name in values)) {
        values[widget.name] = widget.value;
      }
    }
  }

  return values;
}

/**
 * Ensures a newly created node has all default property values set.
 * Call this after creating a node but before adding it to the graph.
 *
 * @param node - The LiteGraph node instance
 * @param defaults - Map of property name → default value
 */
export function initializeNodeProperties(
  node: any,
  defaults: Record<string, any>,
): void {
  if (!node) return;
  if (!node.properties) node.properties = {};
  for (const [key, defaultValue] of Object.entries(defaults)) {
    if (node.properties[key] === undefined) {
      node.properties[key] = defaultValue;
    }
  }
}
