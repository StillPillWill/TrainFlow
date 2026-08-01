/**
 * Chart.js configuration factory for the loss line chart.
 * Returns options + dataset config objects for use with react-chartjs-2.
 */

export function createLossChartConfig(canvasRef) {
  const dataset = {
    label: 'Loss',
    type: 'line',
    tension: 0.4,
    borderWidth: 2,
    borderColor: '#22c55e',
    pointRadius: 0,
    fill: true,
    backgroundColor: (ctx) => {
      if (!ctx.chart?.chartArea) return 'transparent';
      const { top, bottom } = ctx.chart.chartArea;
      const canvas = ctx.chart.canvas;
      const gradient = canvas.getContext('2d').createLinearGradient(0, top, 0, bottom);
      gradient.addColorStop(0, 'rgba(34, 197, 94, 0.3)');
      gradient.addColorStop(1, 'rgba(34, 197, 94, 0)');
      return gradient;
    },
    data: [],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 0 },
    plugins: { legend: { display: false } },
    scales: {
      x: {
        display: true,
        title: { display: true, text: 'Step' },
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
        ticks: { color: 'rgba(248, 250, 252, 0.4)' },
      },
      y: {
        display: true,
        title: { display: true, text: 'Loss' },
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
        ticks: { color: 'rgba(248, 250, 252, 0.4)' },
      },
    },
  };

  return { options, dataset };
}
