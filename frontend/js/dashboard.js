/**
 * Analytics Dashboard Charts handler for TaskFlow Pro
 */
const DashboardCharts = {
  trendChartInstance: null,
  priorityChartInstance: null,

  initTrendChart(canvasId, labels = [], completedData = [], createdData = []) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    // Clear previous instance
    if (this.trendChartInstance) {
      this.trendChartInstance.destroy();
    }

    // Create glowing gradients
    const completedGradient = ctx.createLinearGradient(0, 0, 0, 300);
    completedGradient.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
    completedGradient.addColorStop(1, 'rgba(16, 185, 129, 0.00)');

    const createdGradient = ctx.createLinearGradient(0, 0, 0, 300);
    createdGradient.addColorStop(0, 'rgba(99, 102, 241, 0.25)');
    createdGradient.addColorStop(1, 'rgba(99, 102, 241, 0.00)');

    this.trendChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Completed Tasks',
            data: completedData,
            borderColor: '#10b981',
            borderWidth: 2,
            backgroundColor: completedGradient,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#10b981',
            pointBorderColor: '#0f131a',
            pointHoverRadius: 6
          },
          {
            label: 'Created Tasks',
            data: createdData,
            borderColor: '#6366f1',
            borderWidth: 2,
            backgroundColor: createdGradient,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#6366f1',
            pointBorderColor: '#0f131a',
            pointHoverRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              color: '#94a3b8',
              font: {
                family: 'Inter',
                size: 12
              },
              boxWidth: 15
            }
          },
          tooltip: {
            mode: 'index',
            intersect: false,
            backgroundColor: '#1e293b',
            titleColor: '#f8fafc',
            bodyColor: '#94a3b8',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1
          }
        },
        scales: {
          y: {
            grid: {
              color: 'rgba(255, 255, 255, 0.05)'
            },
            ticks: {
              color: '#64748b',
              stepSize: 1
            }
          },
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: '#64748b'
            }
          }
        }
      }
    });
  },

  initPriorityChart(canvasId, lowCount = 0, mediumCount = 0, highCount = 0) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    
    // Clear previous instance
    if (this.priorityChartInstance) {
      this.priorityChartInstance.destroy();
    }

    this.priorityChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['High', 'Medium', 'Low'],
        datasets: [{
          data: [highCount, mediumCount, lowCount],
          backgroundColor: [
            '#ef4444', // Danger/High
            '#f59e0b', // Warning/Medium
            '#3b82f6'  // Info/Low
          ],
          borderWidth: 2,
          borderColor: '#0f131a',
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '75%',
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              color: '#94a3b8',
              font: {
                family: 'Inter',
                size: 12
              },
              padding: 15,
              boxWidth: 12
            }
          },
          tooltip: {
            backgroundColor: '#1e293b',
            bodyColor: '#f8fafc',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1
          }
        }
      }
    });
  }
};
