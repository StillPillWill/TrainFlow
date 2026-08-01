import React, { useCallback, useRef } from 'react';
import type { WidgetTypeConfig } from '../widgetRegistry';

export interface FileWidgetProps {
  value: string;
  onChange: (value: string) => void;
  styleConfig: WidgetTypeConfig;
  /** Optional file filter extensions, e.g. ['.py', '.json']. */
  accept?: string[];
  disabled?: boolean;
}

/**
 * File path input widget with a Browse button that opens a native file picker.
 * The text input is read-only; users type paths or click Browse.
 */
export const FileWidget: React.FC<FileWidgetProps> = ({
  value,
  onChange,
  styleConfig,
  accept,
  disabled = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openPicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        // Use the file's name as the value; in a real Electron/Tauri app
        // this would be the full path. For browser, we use the name.
        onChange(file.name);
      }
      // Reset so the same file can be re-selected
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [onChange],
  );

  const handlePathChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(e.target.value);
    },
    [onChange],
  );

  const { colors } = styleConfig;
  const acceptStr = accept?.join(',');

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
      {/* Hidden native file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptStr}
        onChange={handleFileChange}
        style={{ display: 'none' }}
        tabIndex={-1}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handlePathChange}
          placeholder="No file selected…"
          disabled={disabled}
          readOnly={false}
          style={{
            flex: 1,
            minWidth: 0,
            height: 28,
            padding: '0 10px',
            fontSize: 13,
            fontFamily: 'monospace',
            color: '#1E293B',
            backgroundColor: colors.bgTint,
            border: `1.5px solid ${colors.border}`,
            borderRight: 'none',
            borderRadius: '6px 0 0 6px',
            outline: 'none',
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
        />
        <button
          onClick={openPicker}
          disabled={disabled}
          style={{
            height: 28,
            padding: '0 12px',
            fontSize: 12,
            fontWeight: 600,
            fontFamily: 'monospace',
            color: colors.fg,
            backgroundColor: colors.bg,
            border: `1.5px solid ${colors.border}`,
            borderRadius: '0 6px 6px 0',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            transition: 'opacity 0.15s',
            whiteSpace: 'nowrap',
          }}
        >
          Browse
        </button>
      </div>
    </div>
  );
};

export default FileWidget;
