from sklearn.ensemble import IsolationForest, RandomForestClassifier
import numpy as np

class BaroNetEnsemble:
    def __init__(self):
        # Unsupervised anomaly detector
        self.iso_forest = IsolationForest(contamination=0.1, random_state=42)
        # Supervised classifier
        self.rf_classifier = RandomForestClassifier(n_estimators=100, class_weight='balanced', random_state=42)
        
    def fit(self, X, y):
        self.iso_forest.fit(X)
        self.rf_classifier.fit(X, y)
        
    def predict_proba(self, X):
        # 1. Get unsupervised anomaly score (invert so higher = more anomalous)
        iso_scores = -self.iso_forest.score_samples(X) 
        iso_scores = (iso_scores - iso_scores.min()) / (iso_scores.max() - iso_scores.min()) # Normalize 0-1
        
        # 2. Get supervised probability of 'storm' class
        rf_probs = self.rf_classifier.predict_proba(X)
        storm_class_idx = list(self.rf_classifier.classes_).index('storm')
        rf_scores = rf_probs[:, storm_class_idx]
        
        # 3. Ensemble: Weighted average (Supervised gets higher weight if confident)
        final_score = (0.3 * iso_scores) + (0.7 * rf_scores)
        return final_score
