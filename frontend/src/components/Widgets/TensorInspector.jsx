import { validate_pin_data, format_shape, format_memory, format_samples } from './tensor_utils';

export default function TensorInspector({ pinData, pinPosition, visible }) {
  if (!visible || !pinData || !validate_pin_data(pinData)) return null;

  const { shape, dtype, memory, samples } = pinData;
  const formattedShape = shape && shape.length > 0 ? format_shape(shape) : 'scalar';
  const formattedMemory = format_memory(memory);
  const formattedSamples = samples && samples.length > 0
    ? format_samples(samples).map(s => (typeof s === 'string' && s.length > 10 ? s.slice(0, 10) + '…' : s))
    : ['no samples'];

  return (
    <div
      style={{
        position: 'fixed',
        left: (pinPosition?.x ?? 0) + 12,
        top: (pinPosition?.y ?? 0) - 8,
        background: '#0f172a',
        border: '1px solid rgba(74, 158, 255, 0.3)',
        borderRadius: '6px',
        padding: '8px 12px',
        fontFamily: '12px monospace',
        color: '#f8fafc',
        maxWidth: '280px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
        zIndex: 9999,
        pointerEvents: 'none',
      }}
    >
      <div>
        <span style={{ color: '#4a9eff' }}>Shape: </span>
        {formattedShape}
      </div>
      <div>
        <span style={{ color: '#4a9eff' }}>Dtype: </span>
        {dtype}
      </div>
      <div>
        <span style={{ color: '#4a9eff' }}>Memory: </span>
        {formattedMemory}
      </div>
      <div>
        <span style={{ color: '#4a9eff' }}>Samples: </span>
        {formattedSamples.join(', ')}
      </div>
    </div>
  );
}
