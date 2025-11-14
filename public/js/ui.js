// UI utility functions

function updateStatus(msg) {
  let statusEl = document.getElementById('status');
  if (statusEl) statusEl.textContent = msg;
  console.log(msg);
}

function closeInfoPanel() {
  document.getElementById('infoPanel').style.display = 'none';
  selectedPoint = -1;
}

async function showImageInfo(index) {
  if (index < 0 || index >= filePaths.length) return;
  
  try {
    // Fetch metadata from backend
    let response = await fetch('http://localhost:5001/get_image_metadata', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ file_path: filePaths[index] })
    });
    
    let data = await response.json();
    
    if (data.error) {
      console.error(data.error);
      return;
    }
    
    // Update info panel
    document.getElementById('infoFilename').textContent = data.filename;
    document.getElementById('infoDimensions').textContent = `${data.width} × ${data.height} px`;
    document.getElementById('infoSize').textContent = `${data.size_mb} MB (${data.size_bytes.toLocaleString()} bytes)`;
    document.getElementById('infoPath').textContent = data.path;
    document.getElementById('infoCreated').textContent = data.created;
    document.getElementById('infoModified').textContent = data.modified;
    document.getElementById('previewImg').src = images[index].canvas.toDataURL();
    
    // Show panel
    document.getElementById('infoPanel').style.display = 'block';
    
  } catch (error) {
    console.error('Error fetching metadata:', error);
  }
}

async function deleteCurrentImage() {
  if (selectedPoint === -1) {
    alert('Không có điểm nào được chọn!');
    return;
  }
  
  // Store the index before confirmation dialog
  let indexToDelete = selectedPoint;
  let fileToDelete = filenames[indexToDelete];
  let pathToDelete = filePaths[indexToDelete];
  
  console.log(`Attempting to delete index: ${indexToDelete}, file: ${fileToDelete}`);
  
  if (!confirm(`Bạn có chắc muốn xóa file "${fileToDelete}"?`)) {
    return;
  }
  
  try {
    let response = await fetch('http://localhost:5001/delete_image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ file_path: pathToDelete })
    });
    
    let data = await response.json();
    
    if (data.error) {
      alert('Lỗi: ' + data.error);
      return;
    }
    
    console.log(`Successfully deleted: ${fileToDelete}, removing index ${indexToDelete}`);
    
    // Remove from arrays using the stored index
    coordinates.splice(indexToDelete, 1);
    hsvHue.splice(indexToDelete, 1);
    hsvSat.splice(indexToDelete, 1);
    hsvVal.splice(indexToDelete, 1);
    hsvAlpha.splice(indexToDelete, 1);
    images.splice(indexToDelete, 1);
    filenames.splice(indexToDelete, 1);
    filePaths.splice(indexToDelete, 1);
    
    closeInfoPanel();
    updateStatus(`✅ Đã xóa file ${fileToDelete}. Còn lại ${images.length} ảnh.`);
    
  } catch (error) {
    alert('Lỗi khi xóa file: ' + error.message);
  }
}
