const API_BASE = 'http://localhost:5000/api/v1';
const REQUEST_TIMEOUT = 20000; // 20 seconds

const fetchWithRetry = async (url, options = {}, retries = 3) => {
  for (let i = 0; i < retries; i++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        }
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || `Request failed with status ${response.status}`);
      }

      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (i === retries - 1) {
        throw error;
      }

      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
};

const getErrorMessage = (error) => {
  console.error('API Error:', error.message);
  
  if (error.message.includes('Failed to fetch')) {
    return 'Connection to server failed. Please check your network.';
  }
  if (error.message.includes('timeout')) {
    return 'Request timed out. The server may be busy.';
  }
  if (error.message.includes('No data available')) {
    return 'No data available for the selected ticker and period.';
  }
  
  return error.message || 'An unexpected error occurred. Please try again.';
};

export const apiService = {
  getTickers: async () => {
    try {
      const data = await fetchWithRetry(`${API_BASE}/tickers?_=${Date.now()}`);
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  getRiskAnalysis: async (ticker, period = "1mo") => {
    try {
      const data = await fetchWithRetry(
        `${API_BASE}/risk/${ticker}?period=${period}&_=${Date.now()}`
      );
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  compareTickers: async (tickers, period = "1mo") => {
    try {
      const data = await fetchWithRetry(`${API_BASE}/compare?_=${Date.now()}`, {
        method: 'POST',
        body: JSON.stringify({ tickers, period })
      });
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  },

  checkHealth: async () => {
    try {
      const response = await fetch(`${API_BASE}/system/health`);
      return await response.json();
    } catch (error) {
      return { status: "unhealthy", error: error.message };
    }
  }
};