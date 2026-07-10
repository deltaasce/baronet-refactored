import pandas as pd
import numpy as np
import os
import h3

def load_data(filepath, generate_if_missing=True):
    print(f"Loading data from {filepath}")
    if os.path.exists(filepath):
        return pd.read_csv(filepath)
    
    if generate_if_missing:
        print(f"File {filepath} not found. Generating mock dataset...")
        df = generate_mock_data(n_samples=10000)
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        df.to_csv(filepath, index=False)
        return df
    else:
        raise FileNotFoundError(f"File {filepath} not found.")

def generate_mock_data(n_samples=10000):
    np.random.seed(42)
    
    # 85% normal, 10% storm, 5% elevator_noise
    label = np.random.choice([0, 1, 2], size=n_samples, p=[0.85, 0.10, 0.05])
    
    # Generate spatial correlation with multiple H3 cells
    base_h3 = '89283082837ffff'
    neighbors = list(h3.grid_disk(base_h3, 1))
        
    h3_indices = np.random.choice(neighbors, size=n_samples)
    
    data = {
        'timestamp': pd.date_range(start='2024-01-01', periods=n_samples, freq='5min'),
        'h3_index': h3_indices,
        'deviceCount': np.random.poisson(lam=10, size=n_samples) + 1,
        'elevation': np.random.normal(loc=50, scale=10, size=n_samples),
        'drainageClass': np.random.choice([1, 2, 3, 4, 5], size=n_samples),
        'label': label
    }
    
    normal_mean_delta = np.random.normal(loc=0.0, scale=0.5, size=n_samples)
    normal_std_dev = np.random.uniform(0.1, 0.8, size=n_samples)
    normal_max_delta = normal_mean_delta + np.random.uniform(0.1, 0.5, size=n_samples)
    normal_delta_rate = np.random.normal(loc=0.0, scale=0.1, size=n_samples)
    normal_neighbor_mean_delta = np.random.normal(loc=0.0, scale=0.5, size=n_samples)
    
    storm_mean_delta = np.random.normal(loc=-4.5, scale=1.5, size=n_samples)
    storm_std_dev = np.random.uniform(0.5, 2.0, size=n_samples)
    storm_max_delta = storm_mean_delta - np.random.uniform(1.0, 3.0, size=n_samples)
    storm_delta_rate = np.random.normal(loc=-0.8, scale=0.3, size=n_samples)
    storm_neighbor_mean_delta = np.random.normal(loc=-3.0, scale=1.2, size=n_samples)
    
    elevator_mean_delta = np.random.normal(loc=-5.0, scale=2.5, size=n_samples)
    elevator_std_dev = np.random.uniform(1.5, 3.5, size=n_samples)
    elevator_max_delta = elevator_mean_delta - np.random.uniform(2.0, 5.0, size=n_samples)
    elevator_delta_rate = np.random.normal(loc=-2.0, scale=1.0, size=n_samples)
    elevator_neighbor_mean_delta = np.random.normal(loc=0.0, scale=0.5, size=n_samples)
    
    data['meanDelta'] = np.select(
        [label == 0, label == 1, label == 2], 
        [normal_mean_delta, storm_mean_delta, elevator_mean_delta]
    )
    data['stdDev'] = np.select(
        [label == 0, label == 1, label == 2], 
        [normal_std_dev, storm_std_dev, elevator_std_dev]
    )
    data['maxDelta'] = np.select(
        [label == 0, label == 1, label == 2], 
        [normal_max_delta, storm_max_delta, elevator_max_delta]
    )
    data['deltaRate'] = np.select(
        [label == 0, label == 1, label == 2], 
        [normal_delta_rate, storm_delta_rate, elevator_delta_rate]
    )
    data['neighborMeanDelta'] = np.select(
        [label == 0, label == 1, label == 2], 
        [normal_neighbor_mean_delta, storm_neighbor_mean_delta, elevator_neighbor_mean_delta]
    )
    
    data['temp'] = np.where(label == 1, np.random.normal(20, 5, n_samples), np.random.normal(25, 5, n_samples))
    data['humidity'] = np.where(label == 1, np.random.normal(90, 5, n_samples), np.random.normal(60, 15, n_samples))
    data['dewPoint'] = data['temp'] - ((100 - data['humidity']) / 5)
    data['humidity'] = np.clip(data['humidity'], 0, 100)
    
    label_map = {0: 'normal', 1: 'storm', 2: 'elevator_noise'}
    data['label_str'] = [label_map[l] for l in label]
    
    return pd.DataFrame(data)
