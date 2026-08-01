import React, { useCallback } from 'react';
import type { WidgetTypeConfig } from '../widgetRegistry';

export interface BooleanWidgetProps {
  value: boolean;
  onChange: (value: boolean) => void;
  styleConfig: WidgetTypeConfig;
  disabled?: boolean;
}

/**
 * Boolean toggle widget.
 * Renders a custom toggle switch that visually reflects on/off state
 * using the registry's color palette.
 */
export const BooleanWidget: React.FC<BooleanWidgetProps> = ({
  value,
  onChange,
  styleConfig,
  disabled = false,
}) => {
  const toggle = useCallback(() => {
    if (!disabled) onChange(!value);
  }, [value, onChange, disabled]);

  const { colors } = styleConfig;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: colors.fg,
          backgroundColor: colors.bg,
          padding: '2px 8px',
          borderRadius: 4,
          alignSelf: 'flex-start',
          letterSpacing: 0.5,
          textTransform: 'uppercase',
        }}
      >
        {styleConfig.label}
      </label>
      <div
        onClick={toggle}
        role="switch"
        aria-checked={value}
        aria-disabled={disabled}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            toggle();
          }
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
        }}
      >
        {/* Track */}
        <div
          style={{
            position: 'relative',
            width: 36,
            height: 20,
            borderRadius: 10,
            backgroundColor: value ? colors.bg : '#CBD5E1',
            border: `1.5px solid ${value ? colors.border : '#94A3B8'}`,
            transition: 'background-color 0.2s, border-color 0.2s',
          }}
        >
          {/* Thumb */}
          <div
            style={{
              position: 'absolute',
              top: 2,
              left: value ? 18 : 2,
              width: 14,
              height: 14,
              borderRadius: '50%',
              backgroundColor: value ? colors.fg : '#F1F5F9',
              boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
              transition: 'left 0.2s, background-color 0.2s',
            }}
          />
        </div>
        {/* Label */}
        <span
          style={{
            fontSize: 13,
            fontFamily: 'monospace',
            color: value ? colors.bg : '#64748B',
            fontWeight: value ? 600 : 400,
            transition: 'color 0.2s',
          }}
        >
          {value ? 'ON' : 'OFF'}
        </span>
      </div>
    </div>
  );
};

export default BooleanWidget;
