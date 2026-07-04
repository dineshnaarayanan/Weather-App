# Weather Forecasting 🌤️

Weather Forecasting is a premium, visually stunning single-page weather prediction and forecasting application built using modern web standards. It features a highly aesthetic responsive glassmorphic UI, real-time data integrations, automated GPS location tracking, search autocomplete, and dynamic multi-depth particle systems (like rain, snow, drifting clouds, and lightning flashes) that match the current weather state.

![Weather Forecasting Demo](initial_page_load_1782816021473.png)

---

## ✨ Features

- **Branding & Theme**: Clean, professional layout named **Weather Forecasting** designed with a dynamic glassmorphic interface that reacts to changing weather systems.
- **Dynamic Gradient Mesh**: Liquid-like animated color blobs in the background slowly drift, blend, and reshape themselves using performance-optimized CSS blur filter keyframes, changing color scheme to match the weather.
- **Parallax Particle Depths**: Multi-depth particle layers (fast/large foreground drops/flakes and slow/small background drops/flakes) to simulate real 3D precipitation.
- **Real-Time Data Integration**: Driven by the free, open-source **Open-Meteo API** (no private API keys required).
- **Dynamic Weather-State Theming**: The background color gradient and ambient particle systems update dynamically based on the current weather condition of the selected city:
  - *Sunny Day*: Gold-yellow gradient mesh and warm solar highlights.
  - *Clear Night*: Midnight indigo gradient with twinkling stardust.
  - *Rainy / Showery*: Slate-grey atmosphere with cascading raindrops.
  - *Stormy*: Deep dark purple skies with intermittent lightning flashes.
  - *Snowy*: Crisp icy blue-grey skies with gently drifting snowflakes.
  - *Foggy*: Smooth slate-grey mist.
- **24-Hour Trend Chart**: A custom, responsive SVG bezier curve chart that visualizes hourly temperature flow, drawing itself with a self-tracing stroke animation when loaded.
- **Detailed Intelligence Cards**:
  - **Feels Like**: Apparent temperature calculations with contextual descriptions (e.g., wind chill, humidity impact).
  - **Humidity Dial**: A circular radial gauge animating to reflect the exact relative humidity.
  - **Wind Compass**: An interactive compass card featuring a dial needle that rotates to match the wind direction angle.
  - **UV Index Slider**: A colorful gradient track showing the UV strength category (Low, Moderate, High, Extreme).
  - **Sun Status Arc**: A dynamic trajectory showing the sun's path between sunrise and sunset relative to the current local time.
  - **Barometric Pressure Gauge**: A semi-radial gauge monitoring atmospheric pressure with contextual weather system advice.
- **7-Day Outlook with Apple-style indicators**: Displays the week's forecast with aligned temperature range bars, featuring a glowing visual marker showing where *today's current temperature* lies relative to today's range!
- **Search Autocomplete**: Real-time city search powered by the Open-Meteo Geocoding API with instant suggestions dropdown.
- **GPS Location Detection**: Quick location lookup button using browser-native Geolocation and OpenStreetMap reverse geocoding.
- **Fahrenheit / Celsius Toggle**: Instantly switch temperature and wind speed units across the entire dashboard.
- **Local Storage Memory**: Remembers your last searched location and unit preferences, along with a "Recent Places" panel.

---

## 📁 Project Structure

```
weather-app/
│
├── index.html        # Main semantic markup and page structure (Weather Forecasting)
├── style.css         # Glassmorphic UI styles, variables, grids, and keyframe animations
├── app.js            # Core application state, API endpoints, charting, and particle engines
└── README.md         # Documentation and setup instructions
```

---

## 🚀 Getting Started

The application is completely self-contained and runs without any build steps or compilation.

### Prerequisites
You need a modern web browser and a lightweight local server to run the application (necessary for CORS and file resolution during geocoding/OpenStreetMap API calls).

### Running Locally

#### Option 1: Node.js (Recommended)
If you have Node.js installed, run:
```bash
npx http-server -p 8080
```
Then open `http://localhost:8080` in your browser.

#### Option 2: Python
If you have Python installed, run:
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

#### Option 3: VS Code Live Server
If you use VS Code, install the **Live Server** extension, right-click `index.html`, and select **Open with Live Server**.

---

## 🛠️ Built With

- **HTML5**: Structured semantic layouts.
- **CSS3 (Vanilla)**: Grid/Flexbox layouts, glassmorphism, keyframes, custom properties, and custom animations.
- **JavaScript (Vanilla)**: Asynchronous fetch requests, DOM manipulation, mathematical pathing (for SVG gauges and chart coordinates), and canvas particle physics.
- **Open-Meteo Weather API**: Forecasting and geocoding services.
- **Lucide Icons**: Crisp vector UI icons.
- **Nominatim OpenStreetMap API**: Reverse geocoding for GPS detection.
