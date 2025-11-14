// Main p5.js sketch - rendering

function setup() {
  createCanvas(windowWidth, windowHeight - 280, WEBGL);
  cam = createCamera();
  updateStatus('Sẵn sàng! Nhập đường dẫn folder và click Quét folder.');
}

function draw() {
  background(0); // Black background
  
  // Add some lighting
  ambientLight(100);
  pointLight(255, 255, 255, 200, -200, 400);
  
  orbitControl(); // Allow 3D rotation with mouse
  
  if (coordinates.length > 0 && images.length > 0) {
    // Draw axes for reference
    strokeWeight(3);
    
    // X axis - red
    stroke(255, 100, 100);
    line(-300, 0, 0, 300, 0, 0);
    
    // Y axis - green
    stroke(100, 255, 100);
    line(0, -300, 0, 0, 300, 0);
    
    // Z axis - blue
    stroke(100, 150, 255);
    line(0, 0, -300, 0, 0, 300);
    
    // Draw points instead of images
    for (let i = 0; i < coordinates.length; i++) {
      push();
      
      let [x, y, z] = coordinates[i];
      // Scale coordinates for better visualization
      x *= 150;
      y *= 150;
      z *= 150;
      
      translate(x, y, z);
      
      // Map dimensions 4, 5, 6, 7 to HSVA color space
      // Dimension 4 (hsvHue[i]) -> Hue: map to 0-360 degrees
      let hue = map(hsvHue[i] || 0, -3, 3, 0, 360);
      
      // Dimension 5 (hsvSat[i]) -> Saturation: map to 60-100% (vibrant colors)
      let sat = map(hsvSat[i] || 0, -3, 3, 60, 100);
      
      // Dimension 6 (hsvVal[i]) -> Value/Brightness: map to 70-100% (bright colors)
      let val = map(hsvVal[i] || 0, -3, 3, 70, 100);
      
      // Dimension 7 (hsvAlpha[i]) -> Alpha: map to 150-255 (semi-transparent to opaque)
      let alpha = map(hsvAlpha[i] || 0, -3, 3, 150, 255);
      
      colorMode(HSB, 360, 100, 100, 255);
      
      // Color based on state
      noStroke();
      if (i === selectedPoint) {
        fill(hue, 100, 100, 255); // Full saturation, brightness, and opacity for selected
        sphere(14);
      } else if (i === hoveredPoint) {
        fill(hue, sat + 10, 100, 255); // Boost saturation and brightness, full opacity
        sphere(11);
      } else {
        fill(hue, sat, val, alpha); // Use full HSVA from 4 dimensions
        sphere(9);
      }
      
      colorMode(RGB); // Reset to RGB
      
      pop();
    }
    
  } else if (isProcessing) {
    // Loading animation
    push();
    rotateY(frameCount * 0.02);
    rotateX(frameCount * 0.01);
    fill(100, 150, 255);
    noStroke();
    box(50);
    pop();
    
    fill(50);
    textAlign(CENTER);
    textSize(16);
    text("Đang xử lý...", 0, 100);
  } else {
    // Instructions
    fill(200);
    textAlign(CENTER);
    textSize(18);
    text("Nhập đường dẫn folder ở phía trên", 0, 0);
    textSize(14);
    fill(150);
    text("Click vào chấm điểm để xem thông tin ảnh", 0, 30);
  }
}
