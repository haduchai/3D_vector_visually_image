// API calls to backend

async function scanFolder() {
  let folderPath = document.getElementById('folderPath').value.trim();
  
  if (!folderPath) {
    updateStatus('❌ Vui lòng nhập đường dẫn folder!');
    return;
  }
  
  updateStatus('🔍 Đang quét folder...');
  
  try {
    let response = await fetch('http://localhost:5001/list_images', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ folder_path: folderPath })
    });
    
    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }
    
    let data = await response.json();
    
    if (data.error) {
      throw new Error(data.error);
    }
    
    imageCount = data.count;
    updateStatus(`✅ Tìm thấy ${data.count} ảnh. Click "Xử lý ảnh" để bắt đầu.`);
    document.getElementById('uploadBtn').disabled = false;
    
  } catch (error) {
    console.error('Error:', error);
    updateStatus(`❌ Lỗi: ${error.message}. Kiểm tra đường dẫn và đảm bảo server đang chạy!`);
    document.getElementById('uploadBtn').disabled = true;
  }
}

async function processFolder() {
  let folderPath = document.getElementById('folderPath').value.trim();
  
  if (!folderPath) {
    updateStatus('❌ Vui lòng nhập đường dẫn folder!');
    return;
  }
  
  if (imageCount < 3) {
    updateStatus('⚠️ Nên có ít nhất 3 ảnh để PCA hoạt động tốt hơn');
  }
  
  isProcessing = true;
  let btn = document.getElementById('uploadBtn');
  let scanBtn = document.getElementById('scanBtn');
  btn.disabled = true;
  scanBtn.disabled = true;
  
  // Show progress bar
  document.getElementById('progressBar').style.display = 'block';
  document.getElementById('progressFill').style.width = '0%';
  document.getElementById('progressText').textContent = '0% - Chuẩn bị...';
  
  updateStatus(`⚙️ Đang xử lý ${imageCount} ảnh từ folder...`);
  
  // Setup EventSource for real-time progress updates
  let eventSource = new EventSource('http://localhost:5001/progress');
  
  eventSource.onmessage = function(event) {
    let progressData = JSON.parse(event.data);
    console.log('Progress:', progressData);
    
    document.getElementById('progressFill').style.width = progressData.percent + '%';
    document.getElementById('progressText').textContent = `${progressData.percent}% - ${progressData.message}`;
    
    if (progressData.stage === 'done') {
      eventSource.close();
    }
  };
  
  eventSource.onerror = function(error) {
    console.error('EventSource error:', error);
    eventSource.close();
  };
  
  try {
    // Send folder path to Python backend
    let response = await fetch('http://localhost:5001/process_images', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ folder_path: folderPath })
    });
    
    // Close event source if still open
    if (eventSource.readyState !== EventSource.CLOSED) {
      eventSource.close();
    }
    
    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }
    
    let data = await response.json();
    
    if (data.error) {
      throw new Error(data.error);
    }
    
    // Load images and coordinates
    coordinates = data.coordinates;
    hsvHue = data.hsv_hue || [];
    hsvSat = data.hsv_sat || [];
    hsvVal = data.hsv_val || [];
    hsvAlpha = data.hsv_alpha || [];
    filenames = data.filenames || [];
    filePaths = data.file_paths || [];
    images = [];
    
    console.log(`Received ${data.count} coordinates, ${data.images.length} images with HSVA color data`);
    
    // Update progress for image loading phase (80-100%)
    updateStatus(`📥 Đang tải ${data.images.length} ảnh vào trình duyệt...`);
    
    for (let i = 0; i < data.images.length; i++) {
      await new Promise((resolve) => {
        loadImage(data.images[i], (img) => {
          images.push(img);
          // Progress from 80% to 100%
          let percent = 80 + Math.round(((i + 1) / data.images.length) * 20);
          document.getElementById('progressFill').style.width = percent + '%';
          document.getElementById('progressText').textContent = `${percent}% - Đang tải ${filenames[i]}`;
          resolve();
        });
      });
    }
    
    // Hide progress bar
    document.getElementById('progressBar').style.display = 'none';
    
    isProcessing = false;
    btn.disabled = false;
    scanBtn.disabled = false;
    updateStatus(`✅ Hoàn thành! ${images.length} điểm dữ liệu. Click vào chấm để xem thông tin.`);
    
  } catch (error) {
    console.error('Error:', error);
    if (eventSource.readyState !== EventSource.CLOSED) {
      eventSource.close();
    }
    updateStatus(`❌ Lỗi: ${error.message}. Đảm bảo Python server đang chạy!`);
    document.getElementById('progressBar').style.display = 'none';
    isProcessing = false;
    btn.disabled = false;
    scanBtn.disabled = false;
  }
}
