import os
import joblib
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report
import numpy as np

from data_pipeline import load_data
from feature_engineering import extract_features, extract_labels
from model import build_baronet_model

def train():
    print("Loading data...")
    df = load_data('../data/training_data.csv')
    
    print("Extracting features and labels...")
    X = extract_features(df)
    y = extract_labels(df)
    
    print("Splitting data into training and testing sets...")
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print("Scaling features...")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    print("Building model...")
    model = build_baronet_model(input_dim=X_train_scaled.shape[1])
    
    print("Training model...")
    model.fit(
        X_train_scaled, 
        {'reconstructed': X_train_scaled, 'class_probs': y_train},
        validation_data=(X_test_scaled, {'reconstructed': X_test_scaled, 'class_probs': y_test}),
        epochs=10,
        batch_size=32
    )
    
    print("Evaluating model...")
    predictions = model.predict(X_test_scaled)
    class_probs = predictions['class_probs']
    y_pred = np.argmax(class_probs, axis=1)
    
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=['normal', 'storm', 'elevator_noise']))
    
    os.makedirs('../models', exist_ok=True)
    model.save('../models/baronet_ensemble')
    joblib.dump(scaler, '../models/scaler.joblib')
    print("Model and scaler trained and saved successfully.")

if __name__ == '__main__':
    train()
