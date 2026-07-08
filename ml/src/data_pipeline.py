import pandas as pd

def load_data(filepath):
    print(f"Loading data from {filepath}")
    return pd.read_csv(filepath)
