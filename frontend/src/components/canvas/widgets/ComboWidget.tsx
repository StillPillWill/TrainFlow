import React, { useCallback } from 'react';
import type { WidgetTypeConfig } from '../widgetRegistry';

export interface ComboWidgetProps {
  value: string;
  onChange: (value: string) => void;
  styleConfig: WidgetTypeConfig;
  /** Array of options to populate the dropdown. Each can be a string or { label, value }. */
  options: Array<string | { label: string; value: string }>;
  disabled?: boolean;
}

function normalizeOption(
  opt: string | { label: string; value: string },
): { label: string; value: string } {
  return typeof opt === 'string' ? { label: opt, value: opt } : opt;
}

/**
 * Dropdown / select widget.
 * Renders a styled <select> populated with the provided options.
 */
export const ComboWidget: React.FC<ComboWidgetProps> = ({
  value,
  onChange,
  styleConfig,
  options,
  disabled = false,
}) => {
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onChange(e.target.value);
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
      <div style={{ position: 'relative' }}>
        <select
          value={value}
          onChange={handleChange}
          disabled={disabled}
          style={{
            width: '100%',
            padding: '6px 28px 6px 10px',
            fontSize: 13,
            fontFamily: 'monospace',
            color: '#1E293B',
            backgroundColor: colors.bgTint,
            border: `1.5px solid ${colors.border}`,
            borderRadius: 6,
            outline: 'none',
            appearance: 'none',
            WebkitAppearance: 'none',
            MozAppearance: 'none',
            cursor: disabled ? 'not-allowed' : 'pointer',
            boxSizing: 'border-box',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = colors.bg;
            e.currentTarget.style.boxShadow = `0 0 0 2px ${colors.bg}33`;
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = colors.border;
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          {options.length === 0 && (
            <option value="" disabled>
              No options
            </option>
          )}
          {options.map((opt) => {
            const { label, value: val } = normalizeOption(opt);
            return (
              <option key={val} value={val}>
                {label}
              </option>
            );
          })}
        </select>
        {/* Dropdown arrow indicator */}
        <div
          style={{
            position: 'absolute',
            right: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
            fontSize: 10,
            color: colors.border,
          }}
        >
          ▾
        </div>
      </div>
    </div>
  );
};

export default ComboWidget;
