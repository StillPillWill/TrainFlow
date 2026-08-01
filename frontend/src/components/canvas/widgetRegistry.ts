/**
 * Widget Type System & Visual Style Registry
 *
 * Defines all supported widget types for node inputs/outputs and their
 * visual styling. Each widget type maps to a unique color palette so
 * nodes are visually distinct at a glance.
 *
 * Usage:
 *   import { WIDGET_REGISTRY, WidgetType } from './nodeRegistry';
 *   const config = WIDGET_REGISTRY[WidgetType.STRING];
 */

// ---------------------------------------------------------------------------
// Widget Type Enum
// ---------------------------------------------------------------------------

/** All supported input/output widget types for node cards. */
export enum WidgetType {
  /** Free-form text input. */
  STRING = 'STRING',

  /** Numeric (int or float) input. */
  NUMBER = 'NUMBER',

  /** Toggle / checkbox input. */
  BOOLEAN = 'BOOLEAN',

  /** Dropdown / select from a fixed list of options. */
  COMBO = 'COMBO',

  /** File path input (opens file picker). */
  FILE = 'FILE',

  /** Tensor / multi-dimensional array — shown as a compact badge. */
  TENSOR = 'TENSOR',
}

// ---------------------------------------------------------------------------
// Visual Style Types
// ---------------------------------------------------------------------------

/** Colors applied to the widget chip in the node card. */
export interface WidgetColors {
  /** Primary fill color (hex, e.g. '#3B82F6'). */
  bg: string;
  /** Text / icon color on top of the fill. */
  fg: string;
  /** Border color of the widget chip. */
  border: string;
  /** Very light background tint used behind the chip for contrast. */
  bgTint: string;
}

/** Visual style configuration for a single widget type. */
export interface WidgetTypeConfig {
  /** Human-readable label shown in the UI (e.g. "Text"). */
  label: string;
  /** Visual color palette. */
  colors: WidgetColors;
  /** Icon identifier string (maps to an icon set, e.g. Lucide or custom). */
  icon: string;
  /** Default value when a node is created with this widget type. */
  defaultValue: unknown;
  /** Optional short description for tooltips / docs. */
  description?: string;
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

/**
 * Maps every {@link WidgetType} to its default visual config, default value,
 * and display label. Downstream components should read from this map rather
 * than hard-coding styles.
 *
 * @example
 * const { colors, icon, defaultValue } = WIDGET_REGISTRY[WidgetType.NUMBER];
 */
export const WIDGET_REGISTRY: Record<WidgetType, WidgetTypeConfig> = {
  [WidgetType.STRING]: {
    label: 'Text',
    colors: {
      bg: '#3B82F6',
      fg: '#FFFFFF',
      border: '#2563EB',
      bgTint: '#EFF6FF',
    },
    icon: 'type',
    defaultValue: '',
    description: 'Free-form text input for strings, prompts, and labels.',
  },

  [WidgetType.NUMBER]: {
    label: 'Number',
    colors: {
      bg: '#10B981',
      fg: '#FFFFFF',
      border: '#059669',
      bgTint: '#ECFDF5',
    },
    icon: 'hash',
    defaultValue: 0,
    description: 'Numeric input accepting integers and floating-point values.',
  },

  [WidgetType.BOOLEAN]: {
    label: 'Boolean',
    colors: {
      bg: '#F59E0B',
      fg: '#FFFFFF',
      border: '#D97706',
      bgTint: '#FFFBEB',
    },
    icon: 'toggle-right',
    defaultValue: false,
    description: 'True / false toggle for conditional parameters.',
  },

  [WidgetType.COMBO]: {
    label: 'Combo',
    colors: {
      bg: '#8B5CF6',
      fg: '#FFFFFF',
      border: '#7C3AED',
      bgTint: '#F5F3FF',
    },
    icon: 'list',
    defaultValue: '',
    description: 'Dropdown selector from a predefined list of options.',
  },

  [WidgetType.FILE]: {
    label: 'File',
    colors: {
      bg: '#EF4444',
      fg: '#FFFFFF',
      border: '#DC2626',
      bgTint: '#FEF2F2',
    },
    icon: 'file',
    defaultValue: '',
    description: 'File path input that opens a native file picker.',
  },

  [WidgetType.TENSOR]: {
    label: 'Tensor',
    colors: {
      bg: '#06B6D4',
      fg: '#FFFFFF',
      border: '#0891B2',
      bgTint: '#ECFEFF',
    },
    icon: 'grid',
    defaultValue: null,
    description: 'Multi-dimensional array displayed as a compact badge.',
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns the {@link WidgetTypeConfig} for a given widget type string.
 * Falls back to the STRING config if the type is unknown.
 */
export function getWidgetConfig(type: string): WidgetTypeConfig {
  return WIDGET_REGISTRY[type as WidgetType] ?? WIDGET_REGISTRY[WidgetType.STRING];
}

/**
 * Returns just the color palette for a given widget type.
 * Convenience for components that only need styling.
 */
export function getWidgetColors(type: string): WidgetColors {
  return getWidgetConfig(type).colors;
}
