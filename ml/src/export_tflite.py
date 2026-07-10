import os
import tensorflow as tf

def export_models():
    print("Loading trained Keras model...")
    model_path = '../models/baronet_ensemble'
    if not os.path.exists(model_path):
        print(f"Model not found at {model_path}. Run train.py first.")
        return

    # Load the Keras model
    model = tf.keras.models.load_model(model_path)
    
    print("Full ensemble already saved for Cloud Functions at", model_path)
    
    print("Converting full ensemble to TFLite...")
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    
    # Optimize for edge deployment
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    
    tflite_model = converter.convert()
    
    tflite_path = "../models/baronet_ensemble.tflite"
    with open(tflite_path, "wb") as f:
        f.write(tflite_model)
    print(f"TFLite model saved to {tflite_path}")

    # Also export SavedModel for cloud inference
    model.save('../models/baronet_cloud_model')
    print("SavedModel exported to ../models/baronet_cloud_model")

if __name__ == '__main__':
    export_models()
