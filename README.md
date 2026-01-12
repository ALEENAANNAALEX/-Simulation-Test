# Virtual Try-On Application

A web application that allows users to try on a T-shirt using their webcam or by uploading an image. All processing happens locally in the browser - no data is sent to servers.

## Features

- Real-time webcam support with live pose detection
- Image upload for static photos
- AI-powered automatic T-shirt fitting using MediaPipe Pose
- Manual adjustment controls (size, vertical/horizontal position)
- Download results as PNG images


## Approach

This application uses MediaPipe Pose to detect body landmarks (specifically shoulder points) and overlays a 2D T-shirt image:

1. **Pose Detection**: Uses MediaPipe Pose Landmarker Lite to detect shoulder landmarks
2. **Fitting**: Calculates T-shirt size based on shoulder distance (2.3x multiplier) and rotation angle
3. **Rendering**: Uses HTML5 Canvas to overlay the T-shirt with geometric transformations
4. **Adjustments**: Allows manual fine-tuning of scale and position

**Architecture**: Frontend-only, client-side processing with WebAssembly. 

## Assumptions

- Person's upper body (shoulders) is clearly visible in the image/video
- Single person in frame (only first detected person is used)
- T-shirt image (`public/tshirt.png`) exists with transparent background
- Modern browser with WebAssembly and WebGL support
- Good lighting and image quality for best results

## Limitations

- **Single person only**: Detects one person at a time
- **Pose accuracy**: Depends on image quality, lighting, and pose clarity. May struggle with extreme angles or occluded shoulders
- **2D overlay**: Simple geometric model based on shoulders only. Doesn't account for body shape variations or realistic fabric draping
- **Performance**: Real-time processing depends on device capabilities
- **Browser support**: Requires modern browsers (Chrome, Firefox, Edge, Safari). Camera requires HTTPS in production
- **Single T-shirt**: Only supports one T-shirt design
- **Model download**: Requires internet connection for initial MediaPipe model download

## APIs Used

### Google MediaPipe Pose API
- **Package**: `@mediapipe/tasks-vision` (v0.10.0)
- **Model**: Pose Landmarker Lite
- **Sources**: 
  - WASM: `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm`
  - Model: `storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`
- **Purpose**: Detects 33 body landmarks, uses shoulder landmarks (11, 12) for T-shirt positioning

### Browser APIs
- **MediaDevices API**: Camera/webcam access
- **Canvas API**: Image rendering
- **FileReader API**: Image file reading
- **WebAssembly**: MediaPipe model execution

### Other Resources
- **Google Fonts**: Outfit font family
- **CDN Services**: jsDelivr (WASM), Google Cloud Storage (model file)

