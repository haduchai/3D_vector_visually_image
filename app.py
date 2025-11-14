from flask import Flask, request, jsonify, send_from_directory, Response
from flask_cors import CORS
import numpy as np
from PIL import Image
import io
import base64
import os
import glob
import datetime
from sklearn.decomposition import PCA
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.preprocessing import image as keras_image
import json
import time
import threading

app = Flask(__name__, static_folder='public')
CORS(app)

# Global state for progress tracking
processing_progress = {
    'status': 'idle',
    'current': 0,
    'total': 0,
    'message': '',
    'stage': ''  # 'embedding', 'pca', 'encoding', 'done'
}
progress_lock = threading.Lock()

# Load MobileNetV2 model (without top layer to get features)
print("Loading MobileNetV2 model...")
model = MobileNetV2(weights='imagenet', include_top=False, pooling='avg')
print("Model loaded!")

def extract_embedding(img):
    """Extract feature embedding from image using MobileNetV2"""
    # Resize image to 224x224
    img = img.resize((224, 224))
    
    # Convert to array
    img_array = keras_image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = preprocess_input(img_array)
    
    # Extract features
    features = model.predict(img_array, verbose=0)
    return features.flatten()

@app.route('/')
def index():
    return send_from_directory('public', 'index.html')

@app.route('/<path:path>')
def static_files(path):
    return send_from_directory('public', path)

@app.route('/list_images', methods=['POST'])
def list_images():
    """List all images in a folder"""
    try:
        data = request.get_json()
        folder_path = data.get('folder_path', '')
        
        if not folder_path or not os.path.exists(folder_path):
            return jsonify({'error': 'Invalid folder path'}), 400
        
        # Find all image files
        image_extensions = ['*.png', '*.jpg', '*.jpeg', '*.bmp', '*.gif', '*.webp']
        image_files = set()  # Use set to avoid duplicates
        
        for ext in image_extensions:
            image_files.update(glob.glob(os.path.join(folder_path, ext)))
            image_files.update(glob.glob(os.path.join(folder_path, ext.upper())))
        
        image_files = sorted(list(image_files))  # Convert back to sorted list
        
        return jsonify({
            'success': True,
            'count': len(image_files),
            'files': image_files
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/process_images', methods=['POST'])
def process_images():
    global processing_progress
    
    try:
        data = request.get_json()
        folder_path = data.get('folder_path', '')
        
        if not folder_path or not os.path.exists(folder_path):
            return jsonify({'error': 'Invalid folder path'}), 400
        
        # Find all image files
        image_extensions = ['*.png', '*.jpg', '*.jpeg', '*.bmp', '*.gif', '*.webp']
        image_files = set()  # Use set to avoid duplicates
        
        for ext in image_extensions:
            image_files.update(glob.glob(os.path.join(folder_path, ext)))
            image_files.update(glob.glob(os.path.join(folder_path, ext.upper())))
        
        image_files = sorted(list(image_files))  # Convert back to sorted list
        
        if len(image_files) == 0:
            return jsonify({'error': 'No images found in folder'}), 400
        
        print(f"Processing {len(image_files)} images from {folder_path}...")
        
        # Initialize progress
        with progress_lock:
            processing_progress['status'] = 'processing'
            processing_progress['total'] = len(image_files)
            processing_progress['current'] = 0
            processing_progress['stage'] = 'embedding'
        
        # Extract embeddings for all images
        embeddings = []
        image_data = []
        filenames = []
        
        for idx, file_path in enumerate(image_files):
            filename = os.path.basename(file_path)
            print(f"Processing image {idx + 1}/{len(image_files)}: {filename}")
            
            # Update progress
            with progress_lock:
                processing_progress['current'] = idx + 1
                processing_progress['message'] = f"Đang xử lý embedding: {filename}"
            
            # Read image directly from disk
            img = Image.open(file_path).convert('RGB')
            
            # Extract embedding
            embedding = extract_embedding(img)
            embeddings.append(embedding)
            
            # Convert image to base64 for frontend
            buffered = io.BytesIO()
            img.thumbnail((200, 200))  # Resize for faster transfer
            img.save(buffered, format="JPEG")
            img_str = base64.b64encode(buffered.getvalue()).decode()
            image_data.append(f"data:image/jpeg;base64,{img_str}")
            filenames.append(filename)
        
        # Update progress - PCA stage
        with progress_lock:
            processing_progress['stage'] = 'pca'
            processing_progress['message'] = 'Đang áp dụng PCA để giảm chiều dữ liệu...'
        
        # Convert to numpy array
        embeddings = np.array(embeddings)
        print(f"Embeddings shape: {embeddings.shape}")
        
        # Reduce to 7D using PCA (3D for position + 4D for RGBA color)
        n_components = min(7, len(embeddings), embeddings.shape[1])
        if len(embeddings) > n_components:
            pca = PCA(n_components=n_components)
            reduced = pca.fit_transform(embeddings)
            variance_explained = pca.explained_variance_ratio_.sum()
            print(f"PCA variance explained: {variance_explained:.2%}")
        else:
            # If less than required components, pad with zeros
            reduced = np.zeros((len(embeddings), 7))
            reduced[:, :embeddings.shape[1]] = embeddings[:, :min(7, embeddings.shape[1])]
        
        # Pad to 7D if needed
        if reduced.shape[1] < 7:
            padded = np.zeros((len(embeddings), 7))
            padded[:, :reduced.shape[1]] = reduced
            reduced = padded
        
        # Normalize each dimension independently for better visualization
        reduced = (reduced - reduced.mean(axis=0)) / (reduced.std(axis=0) + 1e-8)
        
        # Split into 3D coordinates and 4D HSVA color values
        coordinates_3d = reduced[:, :3].tolist()
        
        # Map dimensions 4, 5, 6, 7 to HSVA (Hue, Saturation, Value, Alpha)
        hsv_hue = reduced[:, 3].tolist()    # Dimension 4 -> Hue
        hsv_sat = reduced[:, 4].tolist()    # Dimension 5 -> Saturation
        hsv_val = reduced[:, 5].tolist()    # Dimension 6 -> Value/Brightness
        hsv_alpha = reduced[:, 6].tolist()  # Dimension 7 -> Alpha/Opacity
        
        # Update progress - done
        with progress_lock:
            processing_progress['stage'] = 'done'
            processing_progress['message'] = 'Hoàn thành xử lý!'
        
        print("Processing complete!")
        
        # Prepare file paths for metadata lookup
        file_paths = {os.path.basename(f): f for f in image_files}
        
        return jsonify({
            'success': True,
            'coordinates': coordinates_3d,
            'hsv_hue': hsv_hue,
            'hsv_sat': hsv_sat,
            'hsv_val': hsv_val,
            'hsv_alpha': hsv_alpha,
            'images': image_data,
            'filenames': filenames,
            'file_paths': list(image_files),  # Full paths for metadata
            'count': len(image_data),
            'total_files': len(image_files),
            'folder': folder_path
        })
    
    except Exception as e:
        print(f"Error: {str(e)}")
        with progress_lock:
            processing_progress['status'] = 'error'
            processing_progress['message'] = str(e)
        return jsonify({'error': str(e)}), 500

@app.route('/progress', methods=['GET'])
def get_progress():
    """Stream progress updates using Server-Sent Events"""
    def generate():
        last_sent = {}
        while True:
            with progress_lock:
                current_state = processing_progress.copy()
            
            # Only send if state changed
            if current_state != last_sent:
                # Calculate percentage based on stage
                if current_state['stage'] == 'embedding':
                    if current_state['total'] > 0:
                        # 0-80% for embedding extraction
                        percent = int((current_state['current'] / current_state['total']) * 80)
                    else:
                        percent = 0
                elif current_state['stage'] == 'pca':
                    percent = 85
                elif current_state['stage'] == 'done':
                    percent = 100
                else:
                    percent = 0
                
                event_data = {
                    'percent': percent,
                    'message': current_state['message'],
                    'stage': current_state['stage'],
                    'current': current_state['current'],
                    'total': current_state['total']
                }
                
                yield f"data: {json.dumps(event_data)}\n\n"
                last_sent = current_state
                
                # Stop streaming when done
                if current_state['stage'] == 'done' or current_state['status'] == 'error':
                    break
            
            time.sleep(0.1)  # Check for updates every 100ms
    
    return Response(generate(), mimetype='text/event-stream')

@app.route('/get_image_metadata', methods=['POST'])
def get_image_metadata():
    """Get metadata for a specific image"""
    try:
        data = request.get_json()
        file_path = data.get('file_path', '')
        
        if not file_path or not os.path.exists(file_path):
            return jsonify({'error': 'Invalid file path'}), 400
        
        # Get file stats
        stat = os.stat(file_path)
        file_size = stat.st_size
        created_time = datetime.datetime.fromtimestamp(stat.st_ctime).strftime('%Y-%m-%d %H:%M:%S')
        modified_time = datetime.datetime.fromtimestamp(stat.st_mtime).strftime('%Y-%m-%d %H:%M:%S')
        
        # Get image dimensions
        img = Image.open(file_path)
        width, height = img.size
        
        return jsonify({
            'success': True,
            'path': file_path,
            'filename': os.path.basename(file_path),
            'size_bytes': file_size,
            'size_mb': round(file_size / (1024 * 1024), 2),
            'width': width,
            'height': height,
            'created': created_time,
            'modified': modified_time
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/delete_image', methods=['POST'])
def delete_image():
    """Delete an image file"""
    try:
        data = request.get_json()
        file_path = data.get('file_path', '')
        
        if not file_path or not os.path.exists(file_path):
            return jsonify({'error': 'Invalid file path'}), 400
        
        # Delete the file
        os.remove(file_path)
        print(f"Deleted: {file_path}")
        
        return jsonify({
            'success': True,
            'message': f'Deleted {os.path.basename(file_path)}'
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5001)
