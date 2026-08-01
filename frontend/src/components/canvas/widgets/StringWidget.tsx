import React, { useState, useEffect, useCallback } from 'react';
import type { WidgetTypeConfig } from '../widgetRegistry';

export interface StringWidgetProps {
  value: string;
  onChange: (value: string) => void;
  styleConfig: WidgetTypeConfig;
  placeholder?: string;
  disabled?: boolean;
}

/**
 * Free-form text input widget.
 * Renders a styled text input that calls onChange on every keystroke.
 */
export const StringWidget: React.FC<StringWidgetProps> = ({
  value,
  onChange,
  styleConfig,
  placeholder = 'Enter text…',
  disabled = false,
}) => {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value;
      setLocalValue(next);
      onChange(next);
    },
    [onChange],
  );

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
      <input
        type="text"
        value={localValue}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        style={{
          width: '100%',
          padding: '6px 10px',
          fontSize: 13,
          fontFamily: 'monospace',
          color: '#1E293B',
          backgroundColor: colors.bgTint,
          border: `1.5px solid ${colors.border}`,
          borderRadius: 6,
          outline: 'none',
          boxSizing: 'border-box',
          transition: 'border-color 0.15s',
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = colors.bg;
          e.currentTarget.style.boxShadow = `0 0 0 2px ${colors.bg}33`;
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = colors.border;
          e.currentTarget.style.boxShadow = 'none';
        }}
      />
    </div>
  );
};

export default StringWidget;
