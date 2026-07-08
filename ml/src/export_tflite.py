import joblib
import json
import skl2onnx
from onnxtflite import convert_onnx_to_tflite

def export_models(model, X_sample):
    # 1. Save full ensemble for Cloud Functions (Python/Node via REST or native binding)
    joblib.dump(model, 'models/baronet_ensemble_v1.joblib')
    
    # 2. Convert Random Forest to ONNX, then to TFLite
    initial_type = [('float_input', skl2onnx.common.data_types.FloatTensorType([None, X_sample.shape[1]]))]
    onnx_model = skl2onnx.convert_sklearn(model.rf_classifier, initial_types=initial_type)
    
    with open("models/rf_model.onnx", "wb") as f:
        f.write(onnx_model.SerializeToString())
        
    # Convert ONNX to TFLite (requires onnxtflite library)
    convert_onnx_to_tflite("models/rf_model.onnx", "models/rf_model.tflite")
