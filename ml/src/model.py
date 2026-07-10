import tensorflow as tf

def build_baronet_model(input_dim=11):
    """
    Builds a multi-task Keras model for BaroNet.
    It contains:
    1. An Autoencoder for unsupervised anomaly detection.
    2. A Classifier for supervised event classification (normal, storm, elevator_noise).
    """
    inputs = tf.keras.Input(shape=(input_dim,), name="input_features")
    
    # --- Unsupervised Anomaly Detector (Autoencoder) ---
    encoded = tf.keras.layers.Dense(8, activation='relu')(inputs)
    encoded = tf.keras.layers.Dense(4, activation='relu')(encoded)
    decoded = tf.keras.layers.Dense(8, activation='relu')(encoded)
    reconstructed = tf.keras.layers.Dense(input_dim, activation='linear', name="reconstructed")(decoded)
    
    # Calculate MSE reconstruction error inside the model for inference convenience
    # We'll use a Lambda layer to keep it in the graph
    reconstruction_error = tf.keras.layers.Lambda(
        lambda x: tf.reduce_mean(tf.square(x[0] - x[1]), axis=1, keepdims=True),
        name="anomaly_score"
    )([inputs, reconstructed])
    
    # --- Supervised Classifier ---
    x = tf.keras.layers.Dense(16, activation='relu')(inputs)
    x = tf.keras.layers.Dense(8, activation='relu')(x)
    class_probs = tf.keras.layers.Dense(3, activation='softmax', name="class_probs")(x)
    
    # The model outputs both the anomaly score and the classification probabilities,
    # as well as the reconstructed input (so we can use MSE loss during training).
    model = tf.keras.Model(
        inputs=inputs, 
        outputs={
            'reconstructed': reconstructed, 
            'class_probs': class_probs,
            'anomaly_score': reconstruction_error
        }
    )
    
    # We compile the model with losses for the reconstructed and class_probs outputs.
    # The anomaly_score output doesn't need a loss, as it's purely for inference.
    model.compile(
        optimizer='adam',
        loss={
            'reconstructed': 'mse', 
            'class_probs': 'sparse_categorical_crossentropy'
        },
        loss_weights={
            'reconstructed': 0.5, 
            'class_probs': 1.0,
            'anomaly_score': 0.0 # No loss applied here
        },
        metrics={
            'class_probs': ['accuracy']
        }
    )
    
    return model
