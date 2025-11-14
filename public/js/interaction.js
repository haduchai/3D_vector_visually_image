// 3D raycasting and interaction utilities

// Convert screen coordinates to 3D ray
function getRay(mx, my) {
  // Get camera position and direction
  let camPos = createVector(cam.eyeX, cam.eyeY, cam.eyeZ);
  let center = createVector(cam.centerX, cam.centerY, cam.centerZ);
  let camUp = createVector(cam.upX, cam.upY, cam.upZ);
  
  // Normalize mouse coordinates to -1 to 1
  let x = (mx / width) * 2 - 1;
  let y = (my / height) * 2 - 1; // Don't flip Y
  
  // Calculate camera basis vectors
  let forward = p5.Vector.sub(center, camPos).normalize();
  let right = p5.Vector.cross(forward, camUp).normalize();
  let up = p5.Vector.cross(right, forward).normalize();
  
  // Field of view factor (adjust based on p5.js default perspective)
  let fovFactor = tan(PI / 6); // Default FOV is about 60 degrees
  let aspectRatio = width / height;
  
  // Calculate ray direction based on mouse position
  let rayDir = forward.copy();
  rayDir.add(p5.Vector.mult(right, x * fovFactor * aspectRatio));
  rayDir.add(p5.Vector.mult(up, y * fovFactor));
  rayDir.normalize();
  
  return { origin: camPos, direction: rayDir };
}

// Calculate distance from point to ray
function distanceToRay(point, ray) {
  // Vector from ray origin to point
  let w = p5.Vector.sub(point, ray.origin);
  
  // Project w onto ray direction
  let proj = w.dot(ray.direction);
  
  // If projection is negative, point is behind camera
  if (proj < 0) return Infinity;
  
  // Find closest point on ray
  let closestPoint = p5.Vector.add(ray.origin, p5.Vector.mult(ray.direction, proj));
  
  // Return distance from point to closest point on ray
  return p5.Vector.dist(point, closestPoint);
}

// Mouse interaction handlers
function mouseClicked() {
  if (coordinates.length === 0) return;
  
  // Don't process clicks on UI elements
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  
  // Check if clicked on info panel area
  let panelEl = document.getElementById('infoPanel');
  if (panelEl && panelEl.style.display === 'block') {
    // Skip if clicking in the panel area (right side of screen)
    if (mouseX > width - 370) return;
  }
  
  // Check if clicked on a point using 3D ray casting
  let minDist = Infinity;
  let clickedPoint = -1;
  
  // Get mouse ray in 3D space
  let mouseRay = getRay(mouseX, mouseY);
  
  for (let i = 0; i < coordinates.length; i++) {
    let [x, y, z] = coordinates[i];
    x *= 150;
    y *= 150;
    z *= 150;
    
    let pointPos = createVector(x, y, z);
    
    // Calculate distance from ray to point
    let dist3D = distanceToRay(pointPos, mouseRay);
    
    if (dist3D < 30 && dist3D < minDist) {
      minDist = dist3D;
      clickedPoint = i;
    }
  }
  
  if (clickedPoint !== -1) {
    selectedPoint = clickedPoint;
    console.log(`Selected point: ${clickedPoint}, file: ${filenames[clickedPoint]}`);
    showImageInfo(clickedPoint);
  } else {
    selectedPoint = -1;
    closeInfoPanel();
  }
}

function mouseMoved() {
  if (coordinates.length === 0) return;
  
  // Check if hovering over a point
  hoveredPoint = -1;
  let minDist = Infinity;
  
  let mouseRay = getRay(mouseX, mouseY);
  
  for (let i = 0; i < coordinates.length; i++) {
    let [x, y, z] = coordinates[i];
    x *= 150;
    y *= 150;
    z *= 150;
    
    let pointPos = createVector(x, y, z);
    let dist3D = distanceToRay(pointPos, mouseRay);
    
    if (dist3D < 30 && dist3D < minDist) {
      minDist = dist3D;
      hoveredPoint = i;
    }
  }
}
