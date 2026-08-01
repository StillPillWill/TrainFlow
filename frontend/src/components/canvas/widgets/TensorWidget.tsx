import React from 'react';
import type { WidgetTypeConfig } from '../widgetRegistry';

export interface TensorInfo {
  /** Tensor shape, e.g. [3, 224, 224] or [1, 512]. */
  shape?: number[];
  /** Data type, e.g. 'float32', 'int64'. */
  dtype?: string;
  /** Optional human-readable label, e.g. "Input Tensor". */
  label?: string;
  /** Optional element count (auto-computed from shape if omitted). */
  elementCount?: number;
}

export interface TensorWidgetProps {
  /** The tensor info to display. Null/undefined shows a placeholder. */
  value: TensorInfo | null;
  onChange?: (value: TensorInfo | null) => void;
  styleConfig: WidgetTypeConfig;
  disabled?: boolean;
}

function formatShape(shape: number[]): string {
  return shape.length === 0 ? 'scalar' : `[${shape.join(', ')}]`;
}

function computeElements(shape: number[]): number {
  return shape.reduce((acc, dim) => acc * dim, 1);
}

function formatNumber(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}

/**
 * Tensor info display widget.
 * Read-only compact badge showing tensor shape, dtype, and element count.
 * No interactive input — this is a display-only widget.
 */
export const TensorWidget: React.FC<TensorWidgetProps> = ({
  value,
  styleConfig,
  disabled = false,
}) => {
  const { colors } = styleConfig;
  const hasData = value != null;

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
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 10px',
          minHeight: 28,
          fontSize: 12,
          fontFamily: 'monospace',
          color: hasData ? colors.bg : '#94A3B8',
          backgroundColor: colors.bgTint,
          border: `1.5px solid ${colors.border}`,
          borderRadius: 6,
          opacity: disabled ? 0.5 : 1,
          flexWrap: 'wrap',
        }}
      >
        {!hasData ? (
          <span style={{ fontStyle: 'italic' }}>No tensor data</span>
        ) : (
          <>
            {/* Shape badge */}
            {value.shape && (
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 4,
                  backgroundColor: `${colors.bg}18`,
                  border: `1px solid ${colors.border}`,
                  fontWeight: 600,
                  fontSize: 12,
                }}
                title={`Shape: ${formatShape(value.shape)}`}
              >
                {formatShape(value.shape)}
              </span>
            )}
            {/* Dtype badge */}
            {value.dtype && (
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 4,
                  backgroundColor: `${colors.bg}18`,
                  border: `1px solid ${colors.border}`,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 0.3,
                }}
                title={`Data type: ${value.dtype}`}
              >
                {value.dtype}
              </span>
            )}
            {/* Element count */}
            {value.shape && (
              <span
                style={{
                  fontSize: 11,
                  color: '#64748B',
                  marginLeft: 'auto',
                }}
                title={`${computeElements(value.shape)} elements`}
              >
                {formatNumber(
                  value.elementCount ?? computeElements(value.shape),
                )}{' '}
                elem
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default TensorWidget;
