import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { useLocation, useNavigate } from 'react-router-dom';

const PredictionPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    area: '',
    temperature: '',
    humidity: '',
    generated: '',
    location: ''
  });
  const [result, setResult] = useState(location.state?.predictionData || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (location.state?.predictionData) {
      setResult(location.state.predictionData);
    }
  }, [location]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const predictionData = {
        area: parseFloat(formData.area),
        temperature: formData.temperature ? parseFloat(formData.temperature) : undefined,
        humidity: formData.humidity ? parseFloat(formData.humidity) : undefined,
        generated: formData.generated ? parseFloat(formData.generated) : undefined,
        location: formData.location
      };
      
      const data = await apiService.predictEnergy(predictionData);
      setResult(data);
    } catch (error) {
      console.error('Prediction failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <button 
        className="mb-4 text-blue-600 hover:underline"
        onClick={() => navigate(-1)}
      >
        &larr; Back to Dashboard
      </button>
      
      <h1 className="text-3xl font-bold mb-6">Energy Consumption Prediction</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Enter Building Details</h2>
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block mb-2">Building Area (m²)</label>
              <input
                type="number"
                name="area"
                value={formData.area}
                onChange={handleChange}
                className="w-full p-2 border rounded"
                required
              />
            </div>
            
            <div className="mb-4">
              <label className="block mb-2">Location (for weather data)</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                className="w-full p-2 border rounded"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block mb-2">Temperature (°C)</label>
                <input
                  type="number"
                  name="temperature"
                  value={formData.temperature}
                  onChange={handleChange}
                  className="w-full p-2 border rounded"
                />
              </div>
              <div>
                <label className="block mb-2">Humidity (%)</label>
                <input
                  type="number"
                  name="humidity"
                  value={formData.humidity}
                  onChange={handleChange}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>
            
            <div className="mb-4">
              <label className="block mb-2">Energy Generated (kWh)</label>
              <input
                type="number"
                name="generated"
                value={formData.generated}
                onChange={handleChange}
                className="w-full p-2 border rounded"
              />
            </div>
            
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Predict Energy Consumption'}
            </button>
          </form>
        </div>
        
        {result && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Prediction Results</h2>
            
            <div className="mb-6">
              <h3 className="text-lg font-medium mb-2">Energy Prediction</h3>
              <p className="text-2xl font-bold">{result.predicted_energy} kWh</p>
            </div>
            
            <div className="mb-6">
              <h3 className="text-lg font-medium mb-2">Weather Data</h3>
              <p>Temperature: {result.weather_data.temperature}°C</p>
              <p>Humidity: {result.weather_data.humidity}%</p>
              <p>Conditions: {result.weather_data.conditions}</p>
            </div>
            
            <div className="mb-6">
              <h3 className="text-lg font-medium mb-2">Energy Prices</h3>
              <p>Current: ${result.energy_prices.current_price}/kWh</p>
              <p>Peak: ${result.energy_prices.peak_price}/kWh</p>
              <p>Off-Peak: ${result.energy_prices.off_peak_price}/kWh</p>
            </div>
            
            {result.recommendations.length > 0 ? (
              <div>
                <h3 className="text-lg font-medium mb-2">Optimization Recommendations</h3>
                <ul className="space-y-3">
                  {result.recommendations.map((rec, index) => (
                    <li key={index} className="p-3 bg-blue-50 rounded">
                      <p className="font-medium">{rec.component}: {rec.action}</p>
                      <p>Estimated savings: {rec.estimated_savings}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-green-600">No optimization recommendations - energy usage is efficient!</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PredictionPage;