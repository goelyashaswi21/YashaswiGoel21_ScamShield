import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.applications import MobileNetV2 # type: ignore
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout # type: ignore
from tensorflow.keras.models import Model # type: ignore
from tensorflow.keras.preprocessing.image import ImageDataGenerator # type: ignore
from sklearn.metrics import classification_report, confusion_matrix
import json

# Define paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "dataset")
MODEL_PARAMS_PATH = os.path.join(BASE_DIR, "model", "scamshield_currency_cnn.keras")
REPORT_PATH = os.path.join(BASE_DIR, "eval_results.json")

# Hyperparameters
IMG_SIZE = (224, 224)
BATCH_SIZE = 16
EPOCHS = 3 # Kept low for hackathon demo speed, real deployments use 20+

def generate_synthetic_data(num_samples_per_class=60):
    """
    Generates dummy images since we don't have time to scrape a 2GB Kaggle dataset.
    Real training simply swaps DATA_DIR with the real 'genuine' & 'fake' folders.
    """
    print("Generating synthetic currency dataset for demonstration...")
    classes = ["genuine", "fake"]
    for c in classes:
        os.makedirs(os.path.join(DATA_DIR, c), exist_ok=True)
    
    from PIL import Image, ImageDraw
    
    for i in range(num_samples_per_class):
        # Genuine: greenish tone like Rs 500
        gen_img = Image.new('RGB', (224, 224), color=(140, 150, 130))
        d = ImageDraw.Draw(gen_img)
        d.text((50, 100), "BHARAT RBI 500", fill=(50, 50, 50))
        gen_img.save(os.path.join(DATA_DIR, "genuine", f"gen_{i}.jpg"))
        
        # Fake: slightly wrong tone (yellowish), missing microprint
        fake_img = Image.new('RGB', (224, 224), color=(160, 160, 100))
        d2 = ImageDraw.Draw(fake_img)
        d2.text((50, 100), "CHILD BANK 500", fill=(20, 20, 20))
        fake_img.save(os.path.join(DATA_DIR, "fake", f"fake_{i}.jpg"))

def build_model():
    """Builds transfer-learning CNN on MobileNetV2 backbone"""
    base_model = MobileNetV2(
        weights='imagenet', 
        include_top=False, 
        input_shape=(IMG_SIZE[0], IMG_SIZE[1], 3)
    )
    
    # Freeze the base model for transfer learning
    for layer in base_model.layers:
        layer.trainable = False
        
    x = base_model.output
    x = GlobalAveragePooling2D()(x)
    x = Dense(128, activation='relu')(x)
    x = Dropout(0.2)(x)
    predictions = Dense(1, activation='sigmoid')(x)
    
    model = Model(inputs=base_model.input, outputs=predictions)
    model.compile(optimizer='adam', loss='binary_crossentropy', metrics=['accuracy'])
    return model

def train():
    """Runs data loading, training, and evaluation"""
    if not os.path.exists(DATA_DIR):
        generate_synthetic_data()
        
    # Data Augmentation & Loading
    datagen = ImageDataGenerator(
        rescale=1./255,
        rotation_range=20,
        width_shift_range=0.1,
        height_shift_range=0.1,
        validation_split=0.2 # 80/20 train/val
    )
    
    # Notice we use 'binary' since it's just fake (1) vs genuine (0)
    train_generator = datagen.flow_from_directory(
        DATA_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary',
        subset='training'
    )
    
    val_generator = datagen.flow_from_directory(
        DATA_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary',
        subset='validation',
        shuffle=False
    )
    
    print("\n--- Model Training (MobileNetV2) ---")
    model = build_model()
    
    history = model.fit(
        train_generator,
        epochs=EPOCHS,
        validation_data=val_generator
    )
    
    # Save Model
    os.makedirs(os.path.dirname(MODEL_PARAMS_PATH), exist_ok=True)
    model.save(MODEL_PARAMS_PATH)
    print(f"Saved trained weights to {MODEL_PARAMS_PATH}")
    
    # Evaluation
    print("\n--- Evaluation on Validation Set ---")
    val_generator.reset()
    preds_prob = model.predict(val_generator)
    preds = (preds_prob > 0.5).astype(int)
    
    true_labels = val_generator.classes
    cm = confusion_matrix(true_labels, preds)
    cr = classification_report(true_labels, preds, target_names=["Genuine (0)", "Fake (1)"], output_dict=True)
    
    results = {
        "accuracy": cr["accuracy"],
        "genuine_metrics": cr["Genuine (0)"],
        "fake_metrics": cr["Fake (1)"],
        "confusion_matrix": cm.tolist(),
        "notes": "Trained on synthetic dataset for hackathon latency."
    }
    
    with open(REPORT_PATH, 'w') as f:
        json.dump(results, f, indent=2)
        
    print("\nTraining complete. Metrics saved.")

if __name__ == "__main__":
    # Disable TF warnings for clean terminal output
    os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'
    train()
