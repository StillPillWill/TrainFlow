import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PropertyPanel from '../PropertyPanel';

const createMockNode = (overrides: Record<string, any> = {}) => ({
  id: 42,
  type: 'LoadModel',
  properties: { model_path: '/models/test.safetensors', batch_size: 8 },
  widgets: [
    { name: 'model_path', type: 'text', value: '/models/test.safetensors' },
    { name: 'batch_size', type: 'number', value: 8, options: { min: 1, max: 64, step: 1 } },
    { name: 'precision', type: 'combo', value: 'fp16', options: { values: ['fp16', 'fp32', 'int8'] } },
    { name: 'use_cache', type: 'toggle', value: true },
  ],
  setProperty: vi.fn(),
  graph: { setDirtyCanvas: vi.fn() },
  ...overrides,
});

describe('PropertyPanel', () => {
  it('renders nothing when node is null', () => {
    const { container } = render(<PropertyPanel node={null} onClose={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  it('renders panel when node is set', () => {
    render(<PropertyPanel node={createMockNode()} onClose={vi.fn()} />);
    expect(screen.getByText('LoadModel')).toBeTruthy();
    expect(screen.getByText('#42')).toBeTruthy();
  });

  it('displays node type name and ID', () => {
    const node = createMockNode({ type: 'DataLoader', id: 7 });
    render(<PropertyPanel node={node} onClose={vi.fn()} />);
    expect(screen.getByText('DataLoader')).toBeTruthy();
    expect(screen.getByText('#7')).toBeTruthy();
  });

  it('renders text input fields', () => {
    render(<PropertyPanel node={createMockNode()} onClose={vi.fn()} />);
    const input = screen.getByDisplayValue('/models/test.safetensors') as HTMLInputElement;
    expect(input.type).toBe('text');
  });

  it('renders number input fields with min/max/step', () => {
    render(<PropertyPanel node={createMockNode()} onClose={vi.fn()} />);
    const input = screen.getByDisplayValue('8') as HTMLInputElement;
    expect(input.type).toBe('number');
    expect(input.min).toBe('1');
    expect(input.max).toBe('64');
    expect(input.step).toBe('1');
  });

  it('renders combo dropdowns with correct options', () => {
    render(<PropertyPanel node={createMockNode()} onClose={vi.fn()} />);
    const select = screen.getByDisplayValue('fp16') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(select.options.length).toBe(3);
  });

  it('renders toggle switches', () => {
    render(<PropertyPanel node={createMockNode()} onClose={vi.fn()} />);
    const toggle = screen.getByRole('switch');
    expect(toggle).toBeTruthy();
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('close button calls onClose', () => {
    const onClose = vi.fn();
    render(<PropertyPanel node={createMockNode()} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText('Close panel'));
    expect(onClose).toHaveBeenCalled();
  });

  it('Edit Node button logs to console', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    render(<PropertyPanel node={createMockNode()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText('Edit Node'));
    expect(consoleSpy).toHaveBeenCalledWith(
      '[PropertyPanel] Edit Node:',
      'LoadModel',
      42
    );
    consoleSpy.mockRestore();
  });

  it('panel has slide-in open class when node is set', () => {
    render(<PropertyPanel node={createMockNode()} onClose={vi.fn()} />);
    const panel = screen.getByText('LoadModel').closest('.tf-pp-panel');
    expect(panel?.classList.contains('tf-pp-panel--open')).toBe(true);
  });

  it('handles empty properties gracefully', () => {
    const node = createMockNode({ properties: {}, widgets: [] });
    render(<PropertyPanel node={node} onClose={vi.fn()} />);
    expect(screen.getByText('No editable properties')).toBeTruthy();
  });

  it('component is properly exported as default', async () => {
    const mod = await import('../PropertyPanel');
    expect(typeof mod.default).toBe('function');
  });
});
