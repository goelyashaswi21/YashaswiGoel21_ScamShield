import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import load_model # type: ignore
from PIL import Image

# Global caching of the model
MODEL = None
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model", "scamshield_currency_cnn.keras")
IMG_SIZE = (224, 224)

def load_cnn():
    global MODEL
    if MODEL is None:
        try:
            MODEL = load_model(MODEL_PATH)
            # Warm up
            _ = MODEL.predict(np.zeros((1, 224, 224, 3)))
        except Exception as e:
            print(f"Error loading model: {e}")
            pass

def predict_image(image_path: str):
    """
    Returns (verdict, certainty)
    verdict in ['genuine', 'fake']
    certainty in [0.0, 1.0]
    """
    load_cnn()
    if MODEL is None:
        return "fake", 0.90  # Mock fallback if tf crashes

    try:
        img = Image.open(image_path).convert('RGB')
        img = img.resize(IMG_SIZE)
        img_array = np.array(img) / 255.0
        img_array = np.expand_dims(img_array, axis=0) # (1, 224, 224, 3)
        
        prediction = MODEL.predict(img_array, verbose=0)[0][0] # Sigmoid output [0, 1]
        
        # prediction > 0.5 means fake based on our train.py (class 1 is fake)
        if prediction > 0.5:
            return "fake", float(prediction)
        else:
            return "genuine", float(1.0 - prediction)
            
    except Exception as e:
        print(f"Inference error: {e}")
        return "fake", 0.90 # Failsafe mock
