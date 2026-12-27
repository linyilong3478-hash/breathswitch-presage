# BreathSwitch

A hands-free lantern game and accessibility switch driven by one live signal: the chest-breathing trace from the Presage SmartSpectra SDK. Breathe in, the lantern rises. Breathe out, it sinks. Catch stars at their height, or use the same signal to highlight one of three big buttons (Yes / Not yet / Help) and confirm with a single key press or click.

Built for the Presage SmartSpectra SDK Challenge: Round Two (Best Game or Interactive Experience + Best Accessibility or Wellbeing Use).

## Run it
Requirements: Node.js 20+, a webcam, and your own Presage API key from physiology.presagetech.com. Adults 18+ only; the camera starts only when you run the live command.
npm install
PRESAGE_API_KEY=your_key_here npm start
Windows PowerShell: $env:PRESAGE_API_KEY="your_key_here"; npm start
Open http://localhost:4173, sit so your face and chest are visible, breathe normally while the trace calibrates.
Demo mode (no key/camera, clearly labelled synthetic trace): npm run demo
Tests: npm test

## How it works
server.mjs creates SmartSpectraSDK from @smartspectra/node-sdk with requestedMetrics [CHEST_BREATHING, BREATHING_RATE], enableTelemetry false, useCamera(CameraSelection.default), decodeMetrics on each metrics packet, streams breathing.upperTrace + breathing.rate over Server-Sent Events. Note: the native SDK loads graph/models relative to cwd, so startLive chdirs into the platform package (node_modules/@smartspectra/node-sdk-<platform>) before importing — without this, start fails with kConfigurationFailed on Windows.
src/game-logic.mjs: smoothing, rolling calibration, catch detection, scoring, switch target mapping. Unit-tested.
public/index.html: game + switch UI, arrow-key fallback, Space/click confirm, prefers-reduced-motion respected.
Breathing-only metrics avoid SDK v3.5 Unavailable metrics that make start() fail.

## Consent and data handling
Camera runs only after you explicitly start live mode on your own machine; no covert capture. BreathSwitch stores nothing: no video, traces, accounts or analytics. Frames processed by SmartSpectra SDK in-process; SDK contacts Presage to validate key/count credits; telemetry disabled. Not a medical device; no diagnosis/treatment/health claims.
