import pandas as pd
from sklearn.preprocessing import StandardScaler

def get_feature_columns():
    return [
        'meanDelta', 'stdDev', 'deviceCount', 'maxDelta', 'deltaRate', 
        'neighborMeanDelta', 'temp', 'humidity', 'dewPoint', 
        'elevation', 'drainageClass'
    ]

def extract_features(df):
    feature_cols = get_feature_columns()
    for col in feature_cols:
        if col not in df.columns:
            df[col] = 0.0
    X = df[feature_cols].copy()
    X = X.fillna(0)
    return X

def extract_labels(df):
    if 'label' in df.columns:
        if df['label'].dtype == 'O':
            label_map = {'normal': 0, 'storm': 1, 'elevator_noise': 2}
            return df['label'].map(label_map).fillna(0).astype(int)
        return df['label'].astype(int)
    return None

def engineer_features(df, is_training=True):
    """
    Legacy method for backward compatibility. 
    It's better to split train/test before scaling in train.py.
    """
    X = extract_features(df)
    scaler = StandardScaler()
    X_scaled = pd.DataFrame(scaler.fit_transform(X), columns=X.columns)
    
    if is_training:
        y = extract_labels(df)
        return X_scaled, y, scaler
    return X_scaled, scaler
