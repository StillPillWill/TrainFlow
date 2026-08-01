import React, { useState, useEffect, useCallback } from 'react';
import type { WidgetTypeConfig } from '../widgetRegistry';

export interface NumberWidgetProps {
  value: number;
  onChange: (value: number) => void;
  styleConfig: WidgetTypeConfig;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

/**
 * Numeric input widget with min/max/step controls.
 * Renders a number input with optional increment/decrement buttons.
 */
export const NumberWidget: React.FC<NumberWidgetProps> = ({
  value,
  onChange,
  styleConfig,
  min,
  max,
  step = 1,
  disabled = false,
}) => {
  const [localValue, setLocalValue] = useState(String(value));

  useEffect(() => {
    setLocalValue(String(value));
  }, [value]);

  const commitChange = useCallback(
    (raw: string) => {
      const num = parseFloat(raw);
      if (!isNaN(num)) {
        let clamped = num;
        if (min !== undefined && num < min) clamped = min;
        if (max !== undefined && num > max) clamped = max;
        onChange(clamped);
        setLocalValue(String(clamped));
      } else {
        setLocalValue(String(value));
      }
    },
    [onChange, min, max, value],
  );

  const increment = useCallback(() => {
    const next = Math.min((max ?? Infinity), value + step);
    onChange(next);
    setLocalValue(String(next));
  }, [value, step, max, onChange]);

  const decrement = useCallback(() => {
    const next = Math.max((min ?? -Infinity), value - step);
    onChange(next);
    setLocalValue(String(next));
  }, [value, step, min, onChange]);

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
      <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
        <button
          onClick={decrement}
          disabled={disabled || (min !== undefined && value <= min)}
          style={{
            width: 28,
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            fontWeight: 700,
            color: colors.bg,
            backgroundColor: colors.bgTint,
            border: `1.5px solid ${colors.border}`,
            borderRight: 'none',
            borderRadius: '6px 0 0 6px',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled || (min !== undefined && value <= min) ? 0.4 : 1,
            transition: 'opacity 0.15s',
          }}
          aria-label="Decrement"
        >
          −
        </button>
        <input
          type="number"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={(e) => commitChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitChange((e.target as HTMLInputElement).value);
          }}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          style={{
            flex: 1,
            minWidth: 0,
            height: 28,
            padding: '0 6px',
            fontSize: 13,
            fontFamily: 'monospace',
            color: '#1E293B',
            backgroundColor: colors.bgTint,
            border: `1.5px solid ${colors.border}`,
            borderTop: `1.5px solid ${colors.border}`,
            borderBottom: `1.5px solid ${colors.border}`,
            borderRadius: 0,
            outline: 'none',
            textAlign: 'center',
            boxSizing: 'border-box',
            MozAppearance: 'textfield',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = colors.bg;
            e.currentTarget.style.boxShadow = `0 0 0 2px ${colors.bg}33`;
          }}
          onBlurCapture={(e) => {
            e.currentTarget.style.borderColor = colors.border;
            e.currentTarget.style.boxShadow = 'none';
          }}
        />
        <button
          onClick={increment}
          disabled={disabled || (max !== undefined && value >= max)}
          style={{
            width: 28,
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            fontWeight: 700,
            color: colors.bg,
            backgroundColor: colors.bgTint,
            border: `1.5px solid ${colors.border}`,
            borderLeft: 'none',
            borderRadius: '0 6px 6px 0',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled || (max !== undefined && value >= max) ? 0.4 : 1,
            transition: 'opacity 0.15s',
          }}
          aria-label="Increment"
        >
          +
        </button>
      </div>
    </div>
  );
};

export default NumberWidget;
