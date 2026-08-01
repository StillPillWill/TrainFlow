/**
 * Widget Components
 *
 * Self-contained React components for each widget type defined in the
 * widgetRegistry. Each component accepts:
 *   - value: the current value
 *   - onChange: callback fired when the user changes the value
 *   - styleConfig: the WidgetTypeConfig from the registry (colors, label, icon)
 *
 * Components do NOT depend on node card internals — they are pure input/display
 * widgets that can be composed anywhere.
 */

import { StringWidget } from './StringWidget';
import { NumberWidget } from './NumberWidget';
import { BooleanWidget } from './BooleanWidget';
import { ComboWidget } from './ComboWidget';
import { FileWidget } from './FileWidget';
import { TensorWidget } from './TensorWidget';

export { StringWidget } from './StringWidget';
export { NumberWidget } from './NumberWidget';
export { BooleanWidget } from './BooleanWidget';
export { ComboWidget } from './ComboWidget';
export { FileWidget } from './FileWidget';
export { TensorWidget } from './TensorWidget';

export type { StringWidgetProps } from './StringWidget';
export type { NumberWidgetProps } from './NumberWidget';
export type { BooleanWidgetProps } from './BooleanWidget';
export type { ComboWidgetProps } from './ComboWidget';
export type { FileWidgetProps } from './FileWidget';
export type { TensorWidgetProps, TensorInfo } from './TensorWidget';

/** Map of widget type strings to their corresponding components. */
const WIDGET_COMPONENTS: Record<string, React.ComponentType<any>> = {
  STRING: StringWidget,
  NUMBER: NumberWidget,
  BOOLEAN: BooleanWidget,
  COMBO: ComboWidget,
  FILE: FileWidget,
  TENSOR: TensorWidget,
};

/**
 * Factory function — returns the appropriate widget component for a given
 * WidgetType string. Useful when rendering dynamic widget lists.
 *
 * @example
 * import { getWidgetComponent } from './widgets';
 * import { WIDGET_REGISTRY, WidgetType } from '../widgetRegistry';
 *
 * const Widget = getWidgetComponent(WidgetType.STRING);
 * return <Widget value={text} onChange={setText} styleConfig={WIDGET_REGISTRY[WidgetType.STRING]} />;
 */
export function getWidgetComponent(type: string): React.ComponentType<any> | null {
  return WIDGET_COMPONENTS[type] ?? null;
}
