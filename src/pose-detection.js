import { PoseLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

let poseLandmarker = undefined;
let runningMode = "IMAGE";

/**
 * Initializes the PoseLandmarker.
 */
export async function createPoseLandmarker() {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
    );

    poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`,
            delegate: "GPU"
        },
        runningMode: runningMode,
        numPoses: 1
    });
    console.log("PoseLandmarker loaded");
}

/**
 * Detects pose in an image or video frame.
 * @param {HTMLImageElement|HTMLVideoElement} image 
 * @param {string} mode - "IMAGE" or "VIDEO"
 */
export async function detectPose(image, mode = "IMAGE") {
    if (!poseLandmarker) {
        await createPoseLandmarker();
    }

    if (runningMode !== mode) {
        runningMode = mode;
        await poseLandmarker.setOptions({ runningMode: mode });
    }

    if (mode === "VIDEO") {
        return poseLandmarker.detectForVideo(image, performance.now());
    } else {
        return poseLandmarker.detect(image);
    }
}

/**
 * Draws the T-shirt overlay on the canvas.
 * @param {HTMLCanvasElement} canvas 
 * @param {HTMLImageElement|HTMLVideoElement} image 
 * @param {Object} results - MediaPipe pose results
 * @param {HTMLImageElement} tShirtImg 
 * @param {Object} adjustments - Adjustment values {scale, vertical, horizontal}
 */
export function drawOverlay(canvas, image, results, tShirtImg, adjustments = { scale: 1.0, vertical: 0, horizontal: 0 }) {
    const ctx = canvas.getContext('2d');

    // Clear and draw original image
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    if (!results.landmarks || results.landmarks.length === 0) return;

    const landmarks = results.landmarks[0];
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];

    if (!leftShoulder || !rightShoulder) return;

    // Calculate center
    const shoulderCenterX = (leftShoulder.x + rightShoulder.x) / 2 * canvas.width;
    const shoulderCenterY = (leftShoulder.y + rightShoulder.y) / 2 * canvas.height;

    // Vector from Right(12) to Left(11).
    const dx = (leftShoulder.x - rightShoulder.x) * canvas.width;
    const dy = (leftShoulder.y - rightShoulder.y) * canvas.height;

    const shoulderDist = Math.sqrt(dx * dx + dy * dy);

    // Fix Angle: Ensure T-shirt is always upright
    // If the angle is > PI/2 or < -PI/2, it means we are detecting "upside down" due to
    // vector direction or coordinate system. We flip it.
    let angle = Math.atan2(dy, dx);
    if (Math.abs(angle) > Math.PI / 2) {
        angle += Math.PI;
    }

    // T-Shirt Fitting Logic
    // 2.3 provides a better fit than 2.6
    const widthMultiplier = 2.3;
    let tShirtWidth = shoulderDist * widthMultiplier;
    
    // Apply scale adjustment
    tShirtWidth *= adjustments.scale || 1.0;

    const aspectRatio = tShirtImg.height / tShirtImg.width;
    const tShirtHeight = tShirtWidth * aspectRatio;

    ctx.save();
    
    // Apply position adjustments in screen space (before rotation)
    const horizontalOffset = adjustments.horizontal || 0;
    const verticalOffset = adjustments.vertical || 0;
    
    // Apply offsets directly to the center position
    const adjustedX = shoulderCenterX + horizontalOffset;
    const adjustedY = shoulderCenterY + verticalOffset;
    
    ctx.translate(adjustedX, adjustedY);
    ctx.rotate(angle);

    // Draw T-shirt
    // We align the "neck" of the T-shirt to the shoulder center.
    // Assuming the neck is ~19% down from the top.
    const neckOffset = tShirtHeight * 0.19;

    ctx.drawImage(
        tShirtImg,
        -tShirtWidth / 2,
        -neckOffset,
        tShirtWidth,
        tShirtHeight
    );

    ctx.restore();
}
