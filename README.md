# 3D Image Embedding Visualization

Ứng dụng trực quan hóa ảnh trong không gian 3D sử dụng MobileNetV2 embedding và PCA.

![3D Visualization](./assets/Screenshot.png)

## 🚀 Cài đặt

### 1. Cài đặt Python dependencies

```bash
pip install -r requirements.txt
```

### 2. Chạy Flask server

```bash
python app.py
```

Server sẽ chạy tại `http://localhost:5001`

## 📖 Cách sử dụng

1. Mở browser và truy cập `http://localhost:5001`
2. Nhập đường dẫn folder chứa ảnh (VD: `C:\Users\tanki\Desktop\test\3d_image_visually\public\images`)
3. Click nút "Quét folder" để kiểm tra số lượng ảnh
4. Click nút "Xử lý ảnh" để bắt đầu
5. Đợi server xử lý (extract embedding bằng MobileNetV2 và giảm chiều bằng PCA)
6. Kéo chuột để xoay không gian 3D và xem các điểm dữ liệu được phân bố
7. Click vào bất kỳ điểm nào để xem thông tin ảnh chi tiết
8. Click nút "Xóa ảnh" trong panel để xóa ảnh khỏi disk


**⚡ Ưu điểm:** Python đọc trực tiếp từ disk - nhanh hơn nhiều so với upload qua HTTP!

## 🛠️ Công nghệ

- **Backend (Python)**: 
  - Flask - Web framework
  - TensorFlow/Keras - MobileNetV2 để extract embeddings
  - Scikit-learn - PCA để giảm chiều xuống 3D
  - Pillow - Xử lý ảnh

- **Frontend (JavaScript)**:
  - p5.js - Vẽ 3D visualization
  - Vanilla JavaScript - Upload và gọi API

## 📝 Luồng xử lý

1. User nhập đường dẫn folder chứa ảnh
2. Frontend gọi API `/list_images` để scan folder
3. User click "Xử lý ảnh", frontend mở SSE connection `/progress` và gửi request đến `/process_images`
4. Backend:
   - Scan folder để tìm tất cả file ảnh (png, jpg, jpeg, bmp, gif, webp)
   - Đọc trực tiếp từ disk (không cần upload)
   - Load MobileNetV2 model (pre-trained trên ImageNet)
   - Extract feature vector (1280 chiều) cho mỗi ảnh (stream progress 0-80%)
   - Áp dụng PCA để giảm từ 1280 chiều xuống **7 chiều** (stream progress 85%)
   - Normalize coordinates
   - Trả về coordinates 3D + 4D HSVA color values + ảnh đã resize
5. Frontend load ảnh vào browser (80-100%)
6. Frontend vẽ các điểm dữ liệu trong không gian 3D với màu sắc từ 4 chiều còn lại


## 📂 Cấu trúc Project

```
3d_image_visually/
├── app.py                      # Flask backend với MobileNetV2 & PCA
├── requirements.txt            # Python dependencies
├── .gitignore                 # Git ignore file
├── README.md                  # Documentation
├── assets/                    # Screenshots & demo images
│   ├── screenshot.png
│   ├── demo.gif
│   ├── ui.png
│   ├── features.png
│   └── architecture.png
└── public/                    # Frontend files
    ├── index.html             # Main HTML
    ├── images/                # Sample images (optional)
    └── js/                    # JavaScript modules
        ├── state.js           # Global state variables
        ├── api.js             # API calls & SSE
        ├── ui.js              # UI functions
        ├── interaction.js     # Mouse & ray casting
        └── sketch.js          # p5.js rendering
```

## 🎨 Tính năng

- ✅ **7D PCA Visualization**: 3D vị trí + 4D màu sắc (HSVA)
  - Chiều 1-3: Tọa độ không gian (x, y, z)
  - Chiều 4: Hue (màu sắc 0-360°)
  - Chiều 5: Saturation (độ bão hòa 60-100%)
  - Chiều 6: Value (độ sáng 70-100%)
  - Chiều 7: Alpha (độ mờ 150-255)
- ✅ Nhập đường dẫn folder (không cần upload - nhanh hơn!)
- ✅ Tự động scan folder và đếm số lượng ảnh
- ✅ Hỗ trợ nhiều định dạng: PNG, JPG, JPEG, BMP, GIF, WEBP
- ✅ **Real-time progress tracking** với Server-Sent Events (SSE)
- ✅ Interactive 3D visualization với orbitControl
- ✅ **Click để xem thông tin ảnh** (file size, dimensions, timestamps)
- ✅ **Xóa ảnh trực tiếp** từ disk trong UI
- ✅ **Black background** với vibrant colors
- ✅ **Ray casting** cho click detection chính xác
- ✅ Python đọc trực tiếp từ disk - tối ưu performance
- ✅ **Modular code structure** - chia thành các module nhỏ dễ quản lý
