import React, { useRef } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
} from 'chart.js';
import useLossStream from './useLossStream';
import { createLossChartConfig } from './chartOptions';

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip);

const containerStyle = {
  position: 'relative',
  width: '100%',
  height: '160px',
  backgroundColor: '#1e293b',
  borderRadius: '8px',
};

export default function LossChart({ data }) {
  const canvasRef = useRef(null);
  const { labels, values } = useLossStream(data);
  const { options, dataset } = createLossChartConfig(canvasRef);

  const chartData = {
    labels,
    datasets: [dataset],
  };

  return (
    <div style={containerStyle}>
      <canvas ref={canvasRef} />
      <Line data={chartData} options={options} />
    </div>
  );
}
