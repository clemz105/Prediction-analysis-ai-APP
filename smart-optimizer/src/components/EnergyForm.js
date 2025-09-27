// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// const EnergyForm = () => {
//   // Main state
//   const [form, setForm] = useState({
//     area: '',
//     temperature: '',
//     humidity: '',
//     generated: '',
//     timestamp: new Date().toISOString().slice(0, 16),
//     buildingType: 'residential'
//   });

//   const [records, setRecords] = useState([]);
//   const [filteredRecords, setFilteredRecords] = useState([]);
//   const [result, setResult] = useState(null);
//   const [isLoading, setIsLoading] = useState(false);
//   const [filters, setFilters] = useState({
//     dateFrom: '',
//     dateTo: '',
//     buildingType: 'all',
//     minEnergy: ''
//   });

//   // Chart data
//   const [chartData, setChartData] = useState([]);

//   // Building types
//   const buildingTypes = [
//     'residential',
//     'commercial',
//     'industrial',
//     'educational',
//     'healthcare'
//   ];

//   useEffect(() => {
//     fetchRecords();
//   }, []);

//   useEffect(() => {
//     applyFilters();
//   }, [records, filters]);

//   useEffect(() => {
//     prepareChartData();
//   }, [filteredRecords]);

//   const fetchRecords = async () => {
//     setIsLoading(true);
//     try {
//       const res = await axios.get('http://127.0.0.1:5000/records');
//       setRecords(res.data);
//     } catch (err) {
//       console.error('Error fetching records:', err);
//       setResult({ feedback: 'Error fetching records' });
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleChange = (e) => {
//     setForm({ ...form, [e.target.name]: e.target.value });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setIsLoading(true);
    
//     try {
//       let res;
//       if (form.id) {
//         res = await axios.put(`http://127.0.0.1:5000/records/${form.id}`, form);
//       } else {
//         res = await axios.post('http://127.0.0.1:5000/records', form);
//       }
      
//       setResult({ feedback: `Record ${form.id ? 'updated' : 'created'} successfully` });
//       resetForm();
//       fetchRecords();
//     } catch (err) {
//       setResult({ feedback: 'Error saving record' });
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleEdit = (record) => {
//     setForm({
//       id: record.id,
//       area: record.area,
//       temperature: record.temperature,
//       humidity: record.humidity,
//       generated: record.generated,
//       timestamp: record.timestamp.slice(0, 16),
//       buildingType: record.buildingType || 'residential'
//     });
//   };

//   const handleDelete = async (id) => {
//     if (window.confirm('Are you sure you want to delete this record?')) {
//       setIsLoading(true);
//       try {
//         await axios.delete(`http://127.0.0.1:5000/records/${id}`);
//         fetchRecords();
//         setResult({ feedback: 'Record deleted successfully' });
//       } catch (err) {
//         setResult({ feedback: 'Error deleting record' });
//       } finally {
//         setIsLoading(false);
//       }
//     }
//   };

//   const resetForm = () => {
//     setForm({
//       id: '',
//       area: '',
//       temperature: '',
//       humidity: '',
//       generated: '',
//       timestamp: new Date().toISOString().slice(0, 16),
//       buildingType: 'residential'
//     });
//   };

//   const predictEnergy = async () => {
//     setIsLoading(true);
//     try {
//       const res = await axios.post('http://127.0.0.1:5000/predict', {
//         area: form.area,
//         temperature: form.temperature,
//         humidity: form.humidity,
//         generated: form.generated,
//         buildingType: form.buildingType
//       });
//       setResult(res.data);
//     } catch (err) {
//       setResult({ feedback: 'Error connecting to prediction service' });
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleFilterChange = (e) => {
//     setFilters({ ...filters, [e.target.name]: e.target.value });
//   };

//   const applyFilters = () => {
//     let filtered = [...records];
    
//     if (filters.dateFrom) {
//       filtered = filtered.filter(r => new Date(r.timestamp) >= new Date(filters.dateFrom));
//     }
    
//     if (filters.dateTo) {
//       filtered = filtered.filter(r => new Date(r.timestamp) <= new Date(`${filters.dateTo}T23:59:59`));
//     }
    
//     if (filters.buildingType !== 'all') {
//       filtered = filtered.filter(r => r.buildingType === filters.buildingType);
//     }
    
//     if (filters.minEnergy) {
//       filtered = filtered.filter(r => parseFloat(r.generated) >= parseFloat(filters.minEnergy));
//     }
    
//     setFilteredRecords(filtered);
//   };

//   const prepareChartData = () => {
//     const data = filteredRecords.map(record => ({
//       date: new Date(record.timestamp).toLocaleDateString(),
//       energy: parseFloat(record.generated),
//       temperature: parseFloat(record.temperature),
//       area: parseFloat(record.area)
//     }));
//     setChartData(data);
//   };

//   const exportToCSV = () => {
//     const headers = ['Date', 'Building Type', 'Area (m²)', 'Temperature (°C)', 'Humidity (%)', 'Energy (kWh)'];
//     const csvContent = [
//       headers.join(','),
//       ...filteredRecords.map(r => [
//         new Date(r.timestamp).toLocaleDateString(),
//         r.buildingType,
//         r.area,
//         r.temperature,
//         r.humidity,
//         r.generated
//       ].join(','))
//     ].join('\n');

//     const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
//     const url = URL.createObjectURL(blob);
//     const link = document.createElement('a');
//     link.href = url;
//     link.setAttribute('download', `energy_records_${new Date().toISOString().slice(0, 10)}.csv`);
//     document.body.appendChild(link);
//     link.click();
//     document.body.removeChild(link);
//   };

//   // Fixed version of the stats calculation
//   const maxEnergy = filteredRecords.length > 0 
//     ? Math.max(...filteredRecords.map(r => parseFloat(r.generated || 0))) 
//     : 0;

//   const minEnergy = filteredRecords.length > 0 
//     ? Math.min(...filteredRecords.map(r => parseFloat(r.generated || 0))) 
//     : 0;

//   return (
//     <div className="energy-app">
//       <div className="form-section">
//         <h2>Energy Record Form</h2>
//         <form onSubmit={handleSubmit}>
//           <div className="form-row">
//             <div className="form-group">
//               <label>Building Area (m²)</label>
//               <input
//                 type="number"
//                 name="area"
//                 value={form.area}
//                 onChange={handleChange}
//                 required
//                 min="0"
//                 step="0.01"
//               />
//             </div>
//             <div className="form-group">
//               <label>Temperature (°C)</label>
//               <input
//                 type="number"
//                 name="temperature"
//                 value={form.temperature}
//                 onChange={handleChange}
//                 required
//                 step="0.1"
//               />
//             </div>
//           </div>

//           <div className="form-row">
//             <div className="form-group">
//               <label>Humidity (%)</label>
//               <input
//                 type="number"
//                 name="humidity"
//                 value={form.humidity}
//                 onChange={handleChange}
//                 required
//                 min="0"
//                 max="100"
//                 step="0.1"
//               />
//             </div>
//             <div className="form-group">
//               <label>Energy Generated (kWh)</label>
//               <input
//                 type="number"
//                 name="generated"
//                 value={form.generated}
//                 onChange={handleChange}
//                 required
//                 min="0"
//                 step="0.01"
//               />
//             </div>
//           </div>

//           <div className="form-row">
//             <div className="form-group">
//               <label>Building Type</label>
//               <select
//                 name="buildingType"
//                 value={form.buildingType}
//                 onChange={handleChange}
//                 required
//               >
//                 {buildingTypes.map(type => (
//                   <option key={type} value={type}>
//                     {type.charAt(0).toUpperCase() + type.slice(1)}
//                   </option>
//                 ))}
//               </select>
//             </div>
//             <div className="form-group">
//               <label>Date & Time</label>
//               <input
//                 type="datetime-local"
//                 name="timestamp"
//                 value={form.timestamp}
//                 onChange={handleChange}
//                 required
//               />
//             </div>
//           </div>

//           <div className="form-actions">
//             <button type="submit" className="btn btn-primary" disabled={isLoading}>
//               {isLoading ? 'Saving...' : form.id ? 'Update Record' : 'Save Record'}
//             </button>
//             {form.id && (
//               <button type="button" onClick={resetForm} className="btn btn-secondary">
//                 Cancel
//               </button>
//             )}
//             <button
//               type="button"
//               onClick={predictEnergy}
//               className="btn btn-accent"
//               disabled={!form.area || !form.temperature || isLoading}
//             >
//               Predict Energy
//             </button>
//           </div>
//         </form>

//         {result && (
//           <div className="result-section">
//             {result.predicted_energy && (
//               <div className="prediction-result">
//                 <h4>Predicted Energy Consumption:</h4>
//                 <p className="prediction-value">{result.predicted_energy} kWh</p>
//               </div>
//             )}
//             {result.feedback && <p className="feedback">{result.feedback}</p>}
//           </div>
//         )}
//       </div>

//       <div className="stats-section">
//         <h3>Statistics</h3>
//         <div className="stats-grid">
//           <div className="stat-item">
//             <h4>Total Records</h4>
//             <p>{records.length}</p>
//           </div>
//           <div className="stat-item">
//             <h4>Avg Energy</h4>
//             <p>
//               {records.length > 0 
//                 ? (records.reduce((sum, r) => sum + parseFloat(r.generated || 0), 0) / records.length).toFixed(2)
//                 : 0} kWh
//             </p>
//           </div>
//           <div className="stat-item">
//             <h4>Max Energy</h4>
//             <p>{maxEnergy.toFixed(2)} kWh</p>
//           </div>
//           <div className="stat-item">
//             <h4>Min Energy</h4>
//             <p>{minEnergy.toFixed(2)} kWh</p>
//           </div>
//         </div>
//       </div>

//       <div className="records-section">
//         <h3>Energy Records</h3>
//         <div className="filters">
//           <div className="filter-group">
//             <label>From Date:</label>
//             <input
//               type="date"
//               name="dateFrom"
//               value={filters.dateFrom}
//               onChange={handleFilterChange}
//             />
//           </div>
//           <div className="filter-group">
//             <label>To Date:</label>
//             <input
//               type="date"
//               name="dateTo"
//               value={filters.dateTo}
//               onChange={handleFilterChange}
//             />
//           </div>
//           <div className="filter-group">
//             <label>Building Type:</label>
//             <select
//               name="buildingType"
//               value={filters.buildingType}
//               onChange={handleFilterChange}
//             >
//               <option value="all">All Types</option>
//               {buildingTypes.map(type => (
//                 <option key={type} value={type}>
//                   {type.charAt(0).toUpperCase() + type.slice(1)}
//                 </option>
//               ))}
//             </select>
//           </div>
//           <div className="filter-group">
//             <label>Min Energy (kWh):</label>
//             <input
//               type="number"
//               name="minEnergy"
//               value={filters.minEnergy}
//               onChange={handleFilterChange}
//               min="0"
//               step="0.01"
//             />
//           </div>
//           <button onClick={exportToCSV} className="btn btn-export">
//             Export to CSV
//           </button>
//         </div>

//         {isLoading ? (
//           <div className="loading">Loading records...</div>
//         ) : filteredRecords.length === 0 ? (
//           <div className="no-records">No records found</div>
//         ) : (
//           <div className="table-container">
//             <table>
//               <thead>
//                 <tr>
//                   <th>Date</th>
//                   <th>Building Type</th>
//                   <th>Area (m²)</th>
//                   <th>Temp (°C)</th>
//                   <th>Humidity (%)</th>
//                   <th>Energy (kWh)</th>
//                   <th>Actions</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {filteredRecords.map(record => (
//                   <tr key={record.id}>
//                     <td>{new Date(record.timestamp).toLocaleDateString()}</td>
//                     <td>{record.buildingType}</td>
//                     <td>{parseFloat(record.area).toFixed(2)}</td>
//                     <td>{parseFloat(record.temperature).toFixed(1)}</td>
//                     <td>{parseFloat(record.humidity).toFixed(1)}</td>
//                     <td>{parseFloat(record.generated).toFixed(2)}</td>
//                     <td className="actions">
//                       <button
//                         onClick={() => handleEdit(record)}
//                         className="btn btn-edit"
//                       >
//                         Edit
//                       </button>
//                       <button
//                         onClick={() => handleDelete(record.id)}
//                         className="btn btn-delete"
//                       >
//                         Delete
//                       </button>
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>

//       <div className="chart-section">
//         <h3>Energy Consumption Trend</h3>
//         <div className="chart-container">
//           {chartData.length > 0 ? (
//             <ResponsiveContainer width="100%" height={400}>
//               <LineChart data={chartData}>
//                 <CartesianGrid strokeDasharray="3 3" />
//                 <XAxis dataKey="date" />
//                 <YAxis />
//                 <Tooltip />
//                 <Legend />
//                 <Line
//                   type="monotone"
//                   dataKey="energy"
//                   stroke="#3498db"
//                   activeDot={{ r: 8 }}
//                 />
//               </LineChart>
//             </ResponsiveContainer>
//           ) : (
//             <div className="no-data">No data available for chart</div>
//           )}
//         </div>
//       </div>

//       <style jsx>{`
//         .energy-app {
//           max-width: 1200px;
//           margin: 0 auto;
//           padding: 20px;
//           font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
//         }
        
//         .form-section, .stats-section, .records-section, .chart-section {
//           margin-bottom: 30px;
//           padding: 20px;
//           background: #f9f9f9;
//           border-radius: 8px;
//           box-shadow: 0 2px 4px rgba(0,0,0,0.1);
//         }
        
//         .form-row {
//           display: flex;
//           gap: 20px;
//           margin-bottom: 15px;
//         }
        
//         .form-group {
//           flex: 1;
//           margin-bottom: 15px;
//         }
        
//         label {
//           display: block;
//           margin-bottom: 5px;
//           font-weight: 600;
//         }
        
//         input, select {
//           width: 100%;
//           padding: 8px;
//           border: 1px solid #ddd;
//           border-radius: 4px;
//         }
        
//         .form-actions {
//           display: flex;
//           gap: 10px;
//           margin-top: 20px;
//         }
        
//         .btn {
//           padding: 8px 16px;
//           border: none;
//           border-radius: 4px;
//           cursor: pointer;
//         }
        
//         .btn-primary {
//           background: #3498db;
//           color: white;
//         }
        
//         .btn-secondary {
//           background: #95a5a6;
//           color: white;
//         }
        
//         .btn-accent {
//           background: #2ecc71;
//           color: white;
//         }
        
//         .btn-edit {
//           background: #3498db;
//           color: white;
//         }
        
//         .btn-delete {
//           background: #e74c3c;
//           color: white;
//         }
        
//         .btn-export {
//           background: #f39c12;
//           color: white;
//         }
        
//         .stats-grid {
//           display: grid;
//           grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
//           gap: 20px;
//         }
        
//         .stat-item {
//           background: white;
//           padding: 15px;
//           border-radius: 4px;
//           text-align: center;
//         }
        
//         .filters {
//           display: flex;
//           flex-wrap: wrap;
//           gap: 15px;
//           margin-bottom: 20px;
//           align-items: flex-end;
//         }
        
//         .filter-group {
//           flex: 1;
//           min-width: 200px;
//         }
        
//         table {
//           width: 100%;
//           border-collapse: collapse;
//         }
        
//         th, td {
//           padding: 12px;
//           text-align: left;
//           border-bottom: 1px solid #ddd;
//         }
        
//         th {
//           background: #3498db;
//           color: white;
//         }
        
//         tr:hover {
//           background: #f5f5f5;
//         }
        
//         .actions {
//           display: flex;
//           gap: 5px;
//         }
        
//         .chart-container {
//           height: 400px;
//           margin-top: 20px;
//         }
        
//         .loading, .no-records, .no-data {
//           padding: 20px;
//           text-align: center;
//           color: #7f8c8d;
//         }
        
//         @media (max-width: 768px) {
//           .form-row {
//             flex-direction: column;
//           }
          
//           .filters {
//             flex-direction: column;
//           }
          
//           .filter-group {
//             width: 100%;
//           }
//         }
//       `}</style>
//     </div>+
//   );
// };

// export default EnergyForm;