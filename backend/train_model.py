import yfinance as yf
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from arch import arch_model
import pickle
from datetime import datetime, timedelta

# Configuration
TICKER = "AAPL"
TRAIN_START = "2020-01-01"
TEST_START = "2023-01-01"

def fetch_and_preprocess_data():
    """Fetch stock data and calculate features"""
    print("🔄 Fetching stock data...")
    data = yf.download(TICKER, start=TRAIN_START)
    
    # Calculate returns and volatility
    data['Returns'] = data['Close'].pct_change()
    data['Volatility'] = data['Returns'].rolling(5).std()
    data = data.dropna()
    
    # Features: Lagged returns and volatility
    for lag in [1, 2, 3, 5]:
        data[f'Return_lag_{lag}'] = data['Returns'].shift(lag)
        data[f'Volatility_lag_{lag}'] = data['Volatility'].shift(lag)
    
    return data.dropna()

def train_volatility_model(data):
    """Train GARCH and Random Forest models"""
    print("🔍 Training models...")
    
    # GARCH Model (for volatility)
    garch = arch_model(data['Returns'], vol='GARCH', p=1, q=1)
    garch_fitted = garch.fit(disp='off')
    
    # Random Forest (for return prediction)
    features = [col for col in data.columns if 'lag_' in col]
    X = data[features]
    y = data['Returns']
    
    # Train-test split
    split_date = TEST_START
    X_train = X[X.index < split_date]
    y_train = y[y.index < split_date]
    X_test = X[X.index >= split_date]
    y_test = y[y.index >= split_date]
    
    rf = RandomForestRegressor(n_estimators=100)
    rf.fit(X_train, y_train)
    
    # Evaluate
    y_pred = rf.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    print(f"📊 Model MAE: {mae:.4f}")
    
    return {
        "garch": garch_fitted,
        "random_forest": rf,
        "features": features
    }

def save_models(models):
    """Save trained models"""
    with open('financial_risk_models.pkl', 'wb') as f:
        pickle.dump(models, f)
    print("💾 Models saved")

if __name__ == '__main__':
    data = fetch_and_preprocess_data()
    models = train_volatility_model(data)
    save_models(models)