import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiService } from '../services/api';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ResponsiveContainer } from 'recharts';
import LoadingSpinner from '../components/Shared/LoadingSpinner';
import './DashboardPage.css';

const DashboardPage = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Form states
  const [recordForm, setRecordForm] = useState({ 
    building_id: '', 
    generated: '',
    timestamp: new Date().toISOString().slice(0, 16) // Current datetime
  });
  
  const [predictionForm, setPredictionForm] = useState({
    building_id: '',
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10), // Tomorrow
    predicted_energy: ''
  });
  
  const [showAddPrediction, setShowAddPrediction] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const [buildingsRes, recordsRes, healthRes, analysisRes] = await Promise.all([
        apiService.getBuildings(user.token),
        apiService.getRecords(user.token),
        apiService.getHealth(),
        apiService.getEnergyAnalysis(user.token)
      ]);

      const energyData = recordsRes.records || [];
      const currentEnergy = energyData.reduce((sum, r) => sum + parseFloat(r.generated || 0), 0);

      setDashboardData({
        buildings: buildingsRes.buildings,
        records: energyData,
        energyConsumption: currentEnergy,
        systemStatus: healthRes.status
      });

      setAnalysisData(analysisRes);
      
      // Set default building for predictions
      if (buildingsRes.buildings?.length > 0) {
        setSelectedBuilding(buildingsRes.buildings[0].id);
        setRecordForm(prev => ({ ...prev, building_id: buildingsRes.buildings[0].id }));
        setPredictionForm(prev => ({ ...prev, building_id: buildingsRes.buildings[0].id }));
      }

    } catch (err) {
      console.error('API Error:', err);
      setError(err.message);
      if (err.message.includes('401')) logout();
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPredictions = async (buildingId) => {
    try {
      const predictionRes = await apiService.getEnergyPredictions(user.token, buildingId, 7);
      setPredictions(predictionRes);
    } catch (err) {
      console.error('Prediction Error:', err);
      setError(err.message);
    }
  };

  useEffect(() => {
    if (selectedBuilding) {
      fetchPredictions(selectedBuilding);
    }
  }, [selectedBuilding]);

  const handleRecordSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      await apiService.addRecord(user.token, {
        building_id: recordForm.building_id,
        generated: recordForm.generated,
        timestamp: recordForm.timestamp
      });
      await fetchDashboardData();
      setRecordForm(prev => ({ ...prev, generated: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePredictionSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      // In a real app, you would have an API endpoint for adding manual predictions
      // For now, we'll just update the local state
      const newPrediction = {
        date: predictionForm.date,
        predicted_energy: parseFloat(predictionForm.predicted_energy)
      };
      
      setPredictions(prev => ({
        ...prev,
        predictions: [...prev.predictions, newPrediction].sort((a, b) => 
          new Date(a.date) - new Date(b.date))
      }));
      
      setPredictionForm(prev => ({ 
        ...prev, 
        predicted_energy: '',
        date: new Date(Date.now() + 86400000).toISOString().slice(0, 10)
      }));
      setShowAddPrediction(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!loading && !user) navigate('/login');
    if (user) fetchDashboardData();
  }, [user, loading]);

  if (loading) return <LoadingSpinner />;
  if (!user) navigate('/login');

  return (
    <div className="dashboard-container">
      <header>
        <h1>Welcome, {user.username}!</h1>
        <div>Status: {dashboardData?.systemStatus || 'Loading...'}</div>
      </header>

      {error && (
        <div className="error">
          {error}
          <button onClick={fetchDashboardData}>Retry</button>
        </div>
      )}

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <>
          <div className="tabs">
            <button 
              className={activeTab === 'dashboard' ? 'active' : ''}
              onClick={() => setActiveTab('dashboard')}
            >
              Dashboard
            </button>
            <button 
              className={activeTab === 'energy' ? 'active' : ''}
              onClick={() => setActiveTab('energy')}
            >
              Prediction Records 
            </button>
            <button 
              className={activeTab === 'analysis' ? 'active' : ''}
              onClick={() => setActiveTab('analysis')}
            >
              Analysis
            </button>
            <button 
              className={activeTab === 'predictions' ? 'active' : ''}
              onClick={() => setActiveTab('predictions')}
            >
              Predictions
            </button>
          </div>

          {activeTab === 'dashboard' ? (
            <div className="dashboard-content">
              <div className="metrics">
                <div className="metric">
                  <h3>Total Energy</h3>
                  <p>{dashboardData?.energyConsumption?.toFixed(2) || 0} kWh</p>
                </div>
                <div className="metric">
                  <h3>Average Daily</h3>
                  <p>{analysisData?.average_energy?.toFixed(2) || 0} kWh</p>
                </div>
                <div className="metric">
                  <h3>Buildings</h3>
                  <p>{dashboardData?.buildings?.length || 0}</p>
                </div>
              </div>
              <div className="chart">
                <h3>Recent Energy Usage</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart
                    data={dashboardData?.records?.slice(0, 10).map(r => ({
                      date: new Date(r.timestamp).toLocaleDateString(),
                      energy: parseFloat(r.generated)
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="energy" stroke="#8884d8" name="Energy (kWh)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : activeTab === 'energy' ? (
            <div className="energy-records">
              <div className="record-form-container">
                <h3>Add New Energy Record</h3>
                <form onSubmit={handleRecordSubmit}>
                  <div className="form-group">
                    <label>Building:</label>
                    <select
                      value={recordForm.building_id}
                      onChange={(e) => setRecordForm({...recordForm, building_id: e.target.value})}
                      required
                    >
                      <option value="">Select Building</option>
                      {dashboardData?.buildings?.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label>Energy (kWh):</label>
                    <input
                      type="number"
                      value={recordForm.generated}
                      onChange={(e) => setRecordForm({...recordForm, generated: e.target.value})}
                      required
                      min="0"
                      step="0.01"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Date & Time:</label>
                    <input
                      type="datetime-local"
                      value={recordForm.timestamp}
                      onChange={(e) => setRecordForm({...recordForm, timestamp: e.target.value})}
                      required
                    />
                  </div>
                  
                  <button type="submit" disabled={isLoading}>
                    {isLoading ? 'Saving...' : 'Add Record'}
                  </button>
                </form>
              </div>

              <div className="records-table">
                <h3>Prediction Records</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Building</th>
                      <th>Energy (kWh)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData?.records?.map(record => (
                      <tr key={record.id}>
                        <td>{new Date(record.timestamp).toLocaleString()}</td>
                        <td>
                          {dashboardData.buildings.find(b => b.id === record.building_id)?.name || 'Unknown'}
                        </td>
                        <td>{parseFloat(record.generated).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'analysis' ? (
            <div className="analysis-content">
              <h2>Energy Consumption Analysis</h2>
              
              <div className="analysis-metrics">
                <div className="metric-card">
                  <h3>Total Energy Consumed</h3>
                  <p>{analysisData?.total_energy?.toFixed(2)} kWh</p>
                </div>
                <div className="metric-card">
                  <h3>Average Daily Consumption</h3>
                  <p>{analysisData?.average_energy?.toFixed(2)} kWh</p>
                </div>
              </div>

              <div className="chart-container">
                <h3>Energy Distribution by Building</h3>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart
                    data={Object.entries(analysisData?.building_stats || {}).map(([id, stats]) => ({
                      name: dashboardData.buildings.find(b => b.id === parseInt(id))?.name || `Building ${id}`,
                      energy: stats.total
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="energy" fill="#82ca9d" name="Total Energy (kWh)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="predictions-content">
              <h2>Energy Consumption Predictions</h2>
              
              <div className="building-selector">
                <label>Select Building:</label>
                <select
                  value={selectedBuilding}
                  onChange={(e) => setSelectedBuilding(parseInt(e.target.value))}
                >
                  {dashboardData?.buildings?.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="prediction-actions">
                <button 
                  onClick={() => setShowAddPrediction(!showAddPrediction)}
                  className="toggle-form-btn"
                >
                  {showAddPrediction ? 'Cancel' : 'Add Manual Prediction'}
                </button>
              </div>

              {showAddPrediction && (
                <div className="prediction-form-container">
                  <h3>Add Manual Prediction</h3>
                  <form onSubmit={handlePredictionSubmit}>
                    <div className="form-group">
                      <label>Building:</label>
                      <select
                        value={predictionForm.building_id}
                        onChange={(e) => setPredictionForm({...predictionForm, building_id: e.target.value})}
                        required
                      >
                        <option value="">Select Building</option>
                        {dashboardData?.buildings?.map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group">
                      <label>Date:</label>
                      <input
                        type="date"
                        value={predictionForm.date}
                        onChange={(e) => setPredictionForm({...predictionForm, date: e.target.value})}
                        required
                        min={new Date().toISOString().slice(0, 10)}
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Predicted Energy (kWh):</label>
                      <input
                        type="number"
                        value={predictionForm.predicted_energy}
                        onChange={(e) => setPredictionForm({...predictionForm, predicted_energy: e.target.value})}
                        required
                        min="0"
                        step="0.01"
                      />
                    </div>
                    
                    <button type="submit" disabled={isLoading}>
                      {isLoading ? 'Saving...' : 'Add Prediction'}
                    </button>
                  </form>
                </div>
              )}

              <div className="chart-container">
                <h3>7-Day Energy Forecast</h3>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart
                    data={predictions?.predictions?.map(p => ({
                      date: new Date(p.date).toLocaleDateString(),
                      predicted: p.predicted_energy
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="predicted" 
                      stroke="#ff7300" 
                      name="Predicted Energy (kWh)" 
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="prediction-table">
                <h3>Detailed Predictions</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Predicted Energy (kWh)</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {predictions?.predictions?.map((p, index) => (
                      <tr key={index}>
                        <td>{new Date(p.date).toLocaleDateString()}</td>
                        <td>{p.predicted_energy.toFixed(2)}</td>
                        <td>
                          <button 
                            className="delete-btn"
                            onClick={() => {
                              setPredictions(prev => ({
                                ...prev,
                                predictions: prev.predictions.filter((_, i) => i !== index)
                              }));
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DashboardPage;