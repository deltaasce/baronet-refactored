import pandas as pd
from sklearn.preprocessing import LabelEncoder

def engineer_features(df):
    # 1. Encode categorical variables
    le = LabelEncoder()
    # Assuming drainageClass was joined from grid_metadata
    df['drainageClass_encoded'] = le.fit_transform(df['drainageClass']) 
    
    # 2. Define feature matrix
    feature_cols = [
        'meanDelta', 'stdDev', 'deviceCount', 'maxDelta', 'deltaRate', 
        'neighborMeanDelta', 'temp', 'humidity', 'dewPoint', 
        'elevation', 'drainageClass_encoded'
    ]
    
    X = df[feature_cols].fillna(0)
    y = df['label'] # 'storm', 'no_storm', 'elevator_noise'
    return X, y
