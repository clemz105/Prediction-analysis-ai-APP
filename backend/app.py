from flask import Flask, request, jsonify
from flask_cors import CORS
import yfinance as yf
import numpy as np
from datetime import datetime, timedelta
from arch import arch_model
import logging
import time
from functools import wraps
import traceback
import pandas as pd

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Updated with 20 top stocks
TICKERS = {
    "AAPL": "Apple Inc.",
    "MSFT": "Microsoft Corporation",
    "GOOGL": "Alphabet Inc. (Google)",
    "AMZN": "Amazon.com Inc.", 
    "TSLA": "Tesla Inc.",
    "BRK-B": "Berkshire Hathaway",
    "NVDA": "NVIDIA Corporation",
    "META": "Meta Platforms (Facebook)",
    "JPM": "JPMorgan Chase & Co.",
    "V": "Visa Inc.",
    "JNJ": "Johnson & Johnson",
    "WMT": "Walmart Inc.",
    "PG": "Procter & Gamble",
    "MA": "Mastercard Incorporated",
    "UNH": "UnitedHealth Group",
    "HD": "The Home Depot",
    "BAC": "Bank of America",
    "DIS": "The Walt Disney Company",
    "PYPL": "PayPal Holdings",
    "ADBE": "Adobe Inc."
}

def handle_errors(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        try:
            return f(*args, **kwargs)
        except Exception as e:
            logger.error(f"Error in {f.__name__}: {str(e)}\n{traceback.format_exc()}")
            return jsonify({
                "error": str(e),
                "message": "An error occurred while processing your request",
                "success": False
            }), 500
    return wrapper

def get_stock_data(ticker, period="1mo"):
    """Enhanced stock data fetcher with retry logic"""
    max_retries = 3
    backoff_factor = 2
    
    # Map frontend periods to yfinance periods
    period_mapping = {
        "1mo": "1mo",
        "3mo": "3mo",
        "1y": "1y",
        "5y": "5y"
    }
    yfinance_period = period_mapping.get(period, "1mo")
    
    for attempt in range(max_retries):
        try:
            data = yf.download(
                ticker,
                period=yfinance_period,
                progress=False,
                timeout=10
            )
            
            if data.empty:
                raise ValueError(f"No data available for {ticker}")
                
            # Calculate returns and clean data
            data['Returns'] = data['Close'].pct_change() * 100
            data = data.dropna()
            
            if len(data) < 5:  # Minimum data points required
                raise ValueError("Insufficient data points")
                
            return data
            
        except Exception as e:
            if attempt == max_retries - 1:
                raise
            time.sleep(backoff_factor ** attempt)

def calculate_risk_metrics(returns):
    """Calculate risk metrics with validation"""
    returns = np.array(returns)
    if len(returns) < 5:
        raise ValueError("Not enough data points for calculation")
    
    var_95 = np.percentile(returns, 5)
    cvar_95 = returns[returns <= var_95].mean()
    
    return {
        "var_95": float(var_95),
        "cvar_95": float(cvar_95),
        "volatility": float(np.std(returns)),
        "max_return": float(np.max(returns)),
        "min_return": float(np.min(returns))
    }

def forecast_volatility(returns):
    """Volatility forecasting with fallback"""
    try:
        if len(returns) < 30:
            return [float(np.std(returns))] * 5
            
        model = arch_model(returns, vol="GARCH", p=1, q=1)
        fitted = model.fit(disp="off")
        forecast = fitted.forecast(horizon=5)
        return [float(v) for v in forecast.variance.values[-1]]
    except Exception:
        # Fallback to simple moving volatility
        volatility = np.std(returns[-30:]) if len(returns) >= 30 else np.std(returns)
        return [float(volatility)] * 5

@app.route('/api/v1/tickers', methods=['GET'])
@handle_errors
def get_tickers():
    return jsonify({
        "success": True,
        "tickers": list(TICKERS.keys()),
        "ticker_names": TICKERS,
        "last_updated": datetime.now().isoformat()
    })

@app.route('/api/v1/risk/<ticker>', methods=['GET'])
@handle_errors
def get_risk_analysis(ticker):
    period = request.args.get('period', default="1mo")
    
    # Validate ticker
    if ticker not in TICKERS:
        return jsonify({
            "success": False,
            "error": "Invalid ticker symbol",
            "message": f"{ticker} is not a supported ticker"
        }), 400
    
    data = get_stock_data(ticker, period)
    returns = data['Returns'].tolist()
    dates = data.index.strftime('%Y-%m-%d').tolist()
    
    risk_metrics = calculate_risk_metrics(returns)
    volatility_forecast = forecast_volatility(returns)
    
    return jsonify({
        "success": True,
        "ticker": ticker,
        "ticker_name": TICKERS[ticker],
        "period": period,
        "returns": returns,
        "dates": dates,
        "risk_metrics": risk_metrics,
        "volatility_forecast": volatility_forecast,
        "generated_at": datetime.now().isoformat()
    })

@app.route('/api/v1/compare', methods=['POST'])
@handle_errors
def compare_tickers():
    data = request.get_json()
    tickers = data.get('tickers', ["AAPL", "MSFT"])
    period = data.get('period', "1mo")
    
    # Validate tickers
    invalid_tickers = [t for t in tickers if t not in TICKERS]
    if invalid_tickers:
        return jsonify({
            "success": False,
            "error": "Invalid tickers",
            "invalid_tickers": invalid_tickers
        }), 400
    
    comparison = {}
    for ticker in tickers:
        try:
            data = get_stock_data(ticker, period)
            returns = data['Returns'].tolist()
            comparison[ticker] = {
                **calculate_risk_metrics(returns),
                "ticker_name": TICKERS[ticker]
            }
        except Exception as e:
            comparison[ticker] = {
                "error": str(e),
                "success": False
            }
    
    return jsonify({
        "success": True,
        "comparison": comparison,
        "period": period,
        "generated_at": datetime.now().isoformat()
    })

@app.route('/api/v1/system/health', methods=['GET'])
def health_check():
    return jsonify({
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.1",
        "supported_tickers": len(TICKERS)
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)