// Global state variables
let images = [];
let coordinates = [];
let hsvHue = [];    // Chiều 4: Hue (0-360)
let hsvSat = [];    // Chiều 5: Saturation (0-100)
let hsvVal = [];    // Chiều 6: Value/Brightness (0-100)
let hsvAlpha = [];  // Chiều 7: Alpha/Opacity (0-255)
let filenames = [];
let filePaths = [];
let imageCount = 0;
let angleX = 0, angleY = 0;
let isProcessing = false;
let selectedPoint = -1;
let hoveredPoint = -1;
let cam; // Camera reference
