import { loadImage, resizeCanvasToDisplaySize } from './utils.js';
import { detectPose, drawOverlay } from './pose-detection.js';

const webcamBtn = document.getElementById('webcamBtn');
const fileInput = document.getElementById('fileUpload');
const outputCanvas = document.getElementById('outputCanvas');
const webcamVideo = document.getElementById('webcamVideo');
const previewContainer = document.getElementById('previewContainer');
const loadingSpinner = document.getElementById('loading');
const placeholder = document.querySelector('.placeholder');
const downloadBtn = document.getElementById('downloadBtn');
const adjustmentsPanel = document.getElementById('adjustmentsPanel');
const scaleSlider = document.getElementById('scaleSlider');
const verticalSlider = document.getElementById('verticalSlider');
const horizontalSlider = document.getElementById('horizontalSlider');
const scaleValue = document.getElementById('scaleValue');
const verticalValue = document.getElementById('verticalValue');
const horizontalValue = document.getElementById('horizontalValue');

let tShirtImg = null;
let webcamStream = null;
let isWebcamActive = false;
let animationFrameId = null;

// Store current state for redrawing with adjustments
let currentPoseResults = null;
let currentImage = null; // Can be HTMLImageElement or HTMLVideoElement
let currentImageMode = null; // "IMAGE" or "VIDEO"

// Adjustment values
let adjustments = {
    scale: 1.0,      // 50-200% (0.5 to 2.0)
    vertical: 0,     // -100 to 100 pixels
    horizontal: 0    // -100 to 100 pixels
};

// Load T-Shirt
async function init() {
    try {
        tShirtImg = await loadImage('/tshirt.png');
        console.log("T-Shirt loaded");
    } catch (e) {
        console.error("Failed to load t-shirt", e);
        alert("Error: T-shirt asset missing! Ensure public/tshirt.png exists.");
    }
}

init();

function showLoading() {
    loadingSpinner.classList.remove('hidden');
}

function hideLoading() {
    loadingSpinner.classList.add('hidden');
}

function hidePlaceholder() {
    if (placeholder) placeholder.style.display = 'none';
}

function showAdjustmentsPanel() {
    adjustmentsPanel.classList.remove('hidden');
}

function hideAdjustmentsPanel() {
    adjustmentsPanel.classList.add('hidden');
}

// Function to redraw with current adjustments
async function redrawWithAdjustments() {
    if (!currentPoseResults || !currentImage || !tShirtImg) return;
    
    if (currentImageMode === "VIDEO" && isWebcamActive) {
        // For webcam, just draw with current frame
        drawOverlay(outputCanvas, currentImage, currentPoseResults, tShirtImg, adjustments);
    } else {
        // For static image, detect pose again and draw
        const results = await detectPose(currentImage, "IMAGE");
        currentPoseResults = results;
        drawOverlay(outputCanvas, currentImage, results, tShirtImg, adjustments);
    }
}

// Webcam Handler
webcamBtn.addEventListener('click', async () => {
    if (isWebcamActive) {
        stopWebcam();
        return;
    }

    // CLEANUP: Reset file input if switching to webcam
    fileInput.value = '';
    hidePlaceholder();
    showLoading();
    downloadBtn.classList.add('hidden'); // Hide download until first frame processed

    try {
        webcamStream = await navigator.mediaDevices.getUserMedia({ video: true });
        webcamVideo.srcObject = webcamStream;
        // webcamVideo.style.display = 'block'; // Hide raw video, show only canvas
        outputCanvas.style.display = 'block'; // Canvas will overlay video

        // Wait for video to be ready
        webcamVideo.onloadeddata = () => {
            console.log("Webcam data loaded");
            isWebcamActive = true;
            webcamBtn.innerHTML = '<span class="icon">⏹</span> Stop Webcam';
            hideLoading();
            resizeCanvasToDisplaySize(outputCanvas, webcamVideo);
            predictWebcam();
            // Show download button for webcam captures
            downloadBtn.classList.remove('hidden');
            downloadBtn.disabled = false;
            // Show adjustments panel for webcam
            showAdjustmentsPanel();
        };
    } catch (err) {
        console.error("Webcam error:", err);
        alert("Camera access denied or not available. Please check permissions.");
        hideLoading();
    }
});

function stopWebcam() {
    if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
        webcamStream = null;
    }
    isWebcamActive = false;
    webcamBtn.innerHTML = '<span class="icon">📸</span> Use Webcam';
    webcamVideo.style.display = 'none';
    cancelAnimationFrame(animationFrameId);
    downloadBtn.classList.add('hidden'); // Hide download when stopping
    hideAdjustmentsPanel();

    // Clear state
    currentPoseResults = null;
    currentImage = null;
    currentImageMode = null;

    // Clear canvas
    const ctx = outputCanvas.getContext('2d');
    ctx.clearRect(0, 0, outputCanvas.width, outputCanvas.height);
}

async function predictWebcam() {
    if (!isWebcamActive) return;

    const results = await detectPose(webcamVideo, "VIDEO");
    currentPoseResults = results;
    currentImage = webcamVideo;
    currentImageMode = "VIDEO";
    drawOverlay(outputCanvas, webcamVideo, results, tShirtImg, adjustments);
    animationFrameId = requestAnimationFrame(predictWebcam);
}

// File Upload Handler
fileInput.addEventListener('change', async (e) => {
    stopWebcam(); // Ensure webcam is off
    const file = e.target.files[0];
    if (!file) return;

    hidePlaceholder();
    showLoading();
    downloadBtn.classList.add('hidden');

    try {
        const img = await loadImage(file);
        outputCanvas.style.display = 'block';

        resizeCanvasToDisplaySize(outputCanvas, img);

        const results = await detectPose(img, "IMAGE");
        console.log("Pose results:", results);

        if (!results.landmarks || results.landmarks.length === 0) {
            alert("No person detected! Please upload a clear photo of a person.");
            hideAdjustmentsPanel();
        } else {
            currentPoseResults = results;
            currentImage = img;
            currentImageMode = "IMAGE";
            
            drawOverlay(outputCanvas, img, results, tShirtImg, adjustments);
            
            // Show adjustments panel
            showAdjustmentsPanel();
        }

        // Show download button after processing
        downloadBtn.classList.remove('hidden');
        downloadBtn.disabled = false;

        // Stop webcam loop if it was somehow active
        if (animationFrameId) cancelAnimationFrame(animationFrameId);

    } catch (err) {
        console.error("Processing error:", err);
        alert(`Error processing image: ${err.message}`);
    } finally {
        hideLoading();
    }
});

// Handle window resize
window.addEventListener('resize', () => {
    if (isWebcamActive) {
        resizeCanvasToDisplaySize(outputCanvas, webcamVideo);
    }
});

// Download Handler
downloadBtn.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = 'virtual-try-on.png';
    link.href = outputCanvas.toDataURL('image/png');
    link.click();
});

// Adjustment Sliders Handlers
scaleSlider.addEventListener('input', (e) => {
    adjustments.scale = parseFloat(e.target.value) / 100; // Convert percentage to multiplier
    scaleValue.textContent = `${Math.round(e.target.value)}%`;
    if (currentImageMode === "VIDEO") {
        // For webcam, adjustments apply in real-time in predictWebcam
        // No need to redraw here as it's already looping
    } else {
        redrawWithAdjustments();
    }
});

verticalSlider.addEventListener('input', (e) => {
    adjustments.vertical = parseFloat(e.target.value);
    verticalValue.textContent = Math.round(e.target.value);
    if (currentImageMode === "VIDEO") {
        // For webcam, adjustments apply in real-time in predictWebcam
    } else {
        redrawWithAdjustments();
    }
});

horizontalSlider.addEventListener('input', (e) => {
    adjustments.horizontal = parseFloat(e.target.value);
    horizontalValue.textContent = Math.round(e.target.value);
    if (currentImageMode === "VIDEO") {
        // For webcam, adjustments apply in real-time in predictWebcam
    } else {
        redrawWithAdjustments();
    }
});
