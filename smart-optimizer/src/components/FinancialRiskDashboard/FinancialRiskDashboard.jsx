import React, { useState, useEffect, useRef } from 'react';
import { Chart as ChartJS, registerables } from 'chart.js';
import { Chart } from 'react-chartjs-2';
import { apiService } from '../../services/api';
import './FinancialRiskDashboard.css';

// Properly register ChartJS components
ChartJS.register(...registerables);

const PERIOD_OPTIONS = [
  { value: '1mo', label: '1 Month' },
  { value: '3mo', label: '3 Months' },
  { value: '1y', label: '1 Year' },
  { value: '5y', label: '5 Years' }
];

// Error boundary for charts
const ChartErrorBoundary = ({ children }) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const errorHandler = (error) => {
      console.error('Chart error:', error);
      setHasError(true);
    };
    
    window.addEventListener('error', errorHandler);
    return () => window.removeEventListener('error', errorHandler);
  }, []);

  if (hasError) {
    return <div className="chart-error">Chart could not be displayed</div>;
  }

  return children;
};

const FinancialRiskDashboard = () => {
  const [ticker, setTicker] = useState('AMZN');
  const [period, setPeriod] = useState('1mo');
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [comparisonData, setComparisonData] = useState(null);
  const [tickers, setTickers] = useState([]);
  const [tickerNames, setTickerNames] = useState({});
  const chartRef = useRef();

  // Fetch available tickers on mount
  useEffect(() => {
    const fetchTickers = async () => {
      try {
        const { tickers: availableTickers, ticker_names } = await apiService.getTickers();
        setTickers(availableTickers);
        setTickerNames(ticker_names);
      } catch (err) {
        setError(err.message);
      }
    };
    fetchTickers();
  }, []);

  // Fetch risk data when ticker or period changes
  useEffect(() => {
    if (!compareMode && ticker) {
      fetchRiskData();
    }
  }, [ticker, period, compareMode]);

  const fetchRiskData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiService.getRiskAnalysis(ticker, period);
      setRiskData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompare = async () => {
    if (compareMode) {
      setCompareMode(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiService.compareTickers(tickers, period);
      setComparisonData(data.comparison);
      setCompareMode(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Prepare chart data
  const prepareChartData = () => {
    if (!riskData && !comparisonData) return { labels: [], datasets: [] };

    if (compareMode) {
      return {
        labels: Object.keys(comparisonData || {}),
        datasets: [
          {
            label: 'Volatility (%)',
            data: Object.values(comparisonData || {}).map(x => x?.volatility || 0),
            backgroundColor: '#36a2eb'
          },
          {
            label: 'VaR (95%)',
            data: Object.values(comparisonData || {}).map(x => x?.var_95 || 0),
            backgroundColor: '#ffce56'
          }
        ]
      };
    }

    return {
      labels: riskData?.dates || [],
      datasets: [{
        label: 'Daily Returns (%)',
        data: riskData?.returns || [],
        borderColor: '#4bc0c0',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.1
      }]
    };
  };

  const prepareVolatilityData = () => ({
    labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5'],
    datasets: [{
      label: 'Volatility Forecast (%)',
      data: riskData?.volatility_forecast || Array(5).fill(0),
      backgroundColor: '#ff6384'
    }]
  });

  const renderMetricCard = (title, value, isNegative = false, description = '') => (
    <div className="metric-card">
      <h3>{title}</h3>
      <p className={`risk-value ${isNegative ? 'negative' : ''}`}>
        {value !== undefined ? value.toFixed(2) + '%' : 'N/A'}
      </p>
      {description && <small>{description}</small>}
    </div>
  );

  return (
    <div className="dashboard-container" ref={chartRef}>
      <header className="dashboard-header">
        <h1>Financial Risk Analytics</h1>
        
        <div className="controls">
          <select 
            value={ticker} 
            onChange={(e) => setTicker(e.target.value)}
            disabled={compareMode || loading}
          >
            {tickers.map(t => (
              <option key={t} value={t}>
                {tickerNames[t] || t}
              </option>
            ))}
          </select>

          <select 
            value={period} 
            onChange={(e) => setPeriod(e.target.value)}
            disabled={compareMode || loading}
          >
            {PERIOD_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button 
            onClick={handleCompare}
            className={compareMode ? 'active' : ''}
            disabled={loading}
          >
            {compareMode ? 'Exit Comparison' : 'Compare All Stocks'}
          </button>
        </div>
      </header>

      {loading && (
        <div className="loader">
          <div className="spinner"></div>
          <p>Loading market data...</p>
        </div>
      )}

      {error && (
        <div className="error-alert">
          <p>{error}</p>
          <button onClick={compareMode ? handleCompare : fetchRiskData}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="dashboard-content">
          {!compareMode ? (
            riskData && (
              <>
                <div className="metrics-grid">
                  {renderMetricCard(
                    'Value at Risk (95%)', 
                    riskData.risk_metrics.var_95, 
                    riskData.risk_metrics.var_95 < 0,
                    'Worst expected daily loss'
                  )}
                  {renderMetricCard(
                    'Volatility', 
                    riskData.risk_metrics.volatility,
                    false,
                    'Standard deviation of returns'
                  )}
                  {renderMetricCard(
                    'Conditional VaR', 
                    riskData.risk_metrics.cvar_95,
                    riskData.risk_metrics.cvar_95 < 0,
                    'Average loss beyond VaR'
                  )}
                </div>

                <div className="chart-container">
                  <h2>{tickerNames[ticker] || ticker} Daily Returns ({PERIOD_OPTIONS.find(p => p.value === period)?.label})</h2>
                  <ChartErrorBoundary>
                    <Chart
                      type="line"
                      data={prepareChartData()}
                      options={{
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                          legend: { position: 'top' },
                          tooltip: {
                            callbacks: {
                              label: (context) => `${context.dataset.label}: ${context.raw}%`
                            }
                          }
                        }
                      }}
                    />
                  </ChartErrorBoundary>
                </div>

                <div className="chart-container">
                  <h2>Volatility Forecast (Next 5 Days)</h2>
                  <ChartErrorBoundary>
                    <Chart
                      type="bar"
                      data={prepareVolatilityData()}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { position: 'top' }
                        }
                      }}
                    />
                  </ChartErrorBoundary>
                </div>
              </>
            )
          ) : (
            comparisonData && (
              <div className="comparison-view">
                <h2>Risk Comparison ({PERIOD_OPTIONS.find(p => p.value === period)?.label})</h2>
                
                <div className="chart-container wide">
                  <ChartErrorBoundary>
                    <Chart
                      type="bar"
                      data={prepareChartData()}
                      options={{
                        responsive: true,
                        plugins: {
                          legend: { position: 'top' }
                        }
                      }}
                    />
                  </ChartErrorBoundary>
                </div>

                <table className="risk-table">
                  <thead>
                    <tr>
                      <th>Stock</th>
                      <th>VaR (95%)</th>
                      <th>Volatility</th>
                      <th>CVaR (95%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(comparisonData).map(([ticker, metrics]) => (
                      <tr key={ticker}>
                        <td>{tickerNames[ticker] || ticker}</td>
                        <td className={metrics.var_95 < 0 ? 'negative' : ''}>
                          {metrics.var_95?.toFixed(2) || 'N/A'}%
                        </td>
                        <td>{metrics.volatility?.toFixed(2) || 'N/A'}%</td>
                        <td className={metrics.cvar_95 < 0 ? 'negative' : ''}>
                          {metrics.cvar_95?.toFixed(2) || 'N/A'}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};

export default FinancialRiskDashboard;