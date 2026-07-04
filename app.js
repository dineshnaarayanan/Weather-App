/**
 * Weather Forecasting - Dynamic Atmospheric Intelligence JS Logic
 * Orchestrates API calls, UI rendering, SVG charting, ambient particles, and gauges.
 */

// --- Global State ---
const state = {
    units: localStorage.getItem('weather_forecasting_units') || 'metric', // 'metric' (°C, km/h) or 'imperial' (°F, mph)
    currentLocation: JSON.parse(localStorage.getItem('weather_forecasting_last_location')) || {
        name: "San Francisco",
        country: "United States",
        region: "California",
        lat: 37.7749,
        lon: -122.4194
    },
    recents: JSON.parse(localStorage.getItem('weather_forecasting_recents')) || [],
    weatherData: null,
    searchDebounceTimer: null
};

// WMO Weather Codes Translation Table
const WMO_CODES = {
    0: { name: 'Clear Sky', class: 'clear-day', icon: 'sunny' },
    1: { name: 'Mainly Clear', class: 'clear-day', icon: 'cloudy-sun' },
    2: { name: 'Partly Cloudy', class: 'cloudy', icon: 'cloudy-sun' },
    3: { name: 'Overcast', class: 'cloudy', icon: 'overcast' },
    45: { name: 'Foggy', class: 'foggy', icon: 'fog' },
    48: { name: 'Rime Fog', class: 'foggy', icon: 'fog' },
    51: { name: 'Light Drizzle', class: 'rainy', icon: 'drizzle' },
    53: { name: 'Moderate Drizzle', class: 'rainy', icon: 'drizzle' },
    55: { name: 'Dense Drizzle', class: 'rainy', icon: 'drizzle' },
    56: { name: 'Light Freezing Drizzle', class: 'rainy', icon: 'drizzle' },
    57: { name: 'Dense Freezing Drizzle', class: 'rainy', icon: 'drizzle' },
    61: { name: 'Slight Rain', class: 'rainy', icon: 'rain' },
    63: { name: 'Moderate Rain', class: 'rainy', icon: 'rain' },
    65: { name: 'Heavy Rain', class: 'rainy', icon: 'rain-heavy' },
    66: { name: 'Light Freezing Rain', class: 'rainy', icon: 'rain' },
    67: { name: 'Heavy Freezing Rain', class: 'rainy', icon: 'rain-heavy' },
    71: { name: 'Slight Snowfall', class: 'snowy', icon: 'snow' },
    73: { name: 'Moderate Snowfall', class: 'snowy', icon: 'snow' },
    75: { name: 'Heavy Snowfall', class: 'snowy', icon: 'snow-heavy' },
    77: { name: 'Snow Grains', class: 'snowy', icon: 'snow' },
    80: { name: 'Slight Rain Showers', class: 'rainy', icon: 'showers' },
    81: { name: 'Moderate Rain Showers', class: 'rainy', icon: 'showers' },
    82: { name: 'Violent Rain Showers', class: 'rainy', icon: 'rain-heavy' },
    85: { name: 'Slight Snow Showers', class: 'snowy', icon: 'snow' },
    86: { name: 'Heavy Snow Showers', class: 'snowy', icon: 'snow-heavy' },
    95: { name: 'Thunderstorm', class: 'stormy', icon: 'thunderstorm' },
    96: { name: 'Thunderstorm with Hail', class: 'stormy', icon: 'thunderstorm' },
    99: { name: 'Severe Thunderstorm', class: 'stormy', icon: 'thunderstorm' }
};

// --- Custom Animated SVG Icon Generator ---
function getAnimatedSVG(iconName, isDay = 1) {
    if (!isDay) {
        if (iconName === 'sunny') iconName = 'moon';
        if (iconName === 'cloudy-sun') iconName = 'cloudy-moon';
    }

    const baseSVG = (content) => `<svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;

    const animations = `
        <style>
            @keyframes rotateSun { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
            @keyframes floatCloud { 0%, 100% { transform: translateY(0) translateX(0); } 50% { transform: translateY(-4px) translateX(3px); } }
            @keyframes floatCloudBack { 0%, 100% { transform: translateY(0) translateX(0); } 50% { transform: translateY(3px) translateX(-4px); } }
            @keyframes dropRain { 0% { transform: translateY(-10px); opacity: 0; } 50% { opacity: 1; } 100% { transform: translateY(18px); opacity: 0; } }
            @keyframes dropSnow { 0% { transform: translateY(-10px) translateX(0); opacity: 0; } 50% { opacity: 1; } 100% { transform: translateY(18px) translateX(6px); opacity: 0; } }
            @keyframes flashLightning { 0%, 92%, 95%, 98%, 100% { opacity: 0; } 93%, 96% { opacity: 1; } }
            @keyframes pulseMoon { 0%, 100% { transform: scale(1); opacity: 0.9; } 50% { transform: scale(1.04); opacity: 1; } }
            @keyframes fogDrift { 0%, 100% { transform: translateX(-6px); } 50% { transform: translateX(6px); } }
            .sun-element { transform-origin: 50px 50px; animation: rotateSun 25s linear infinite; }
            .cloud-front { animation: floatCloud 6s ease-in-out infinite; }
            .cloud-back { animation: floatCloudBack 8s ease-in-out infinite; }
            .rain-drop-svg { animation: dropRain 1.4s ease-in infinite; }
            .snow-flake-svg { animation: dropSnow 2s ease-in-out infinite; }
            .lightning-bolt { animation: flashLightning 6s infinite; }
            .moon-element { transform-origin: 45px 45px; animation: pulseMoon 4s ease-in-out infinite; }
            .fog-line { animation: fogDrift 6s ease-in-out infinite; }
        </style>
    `;

    switch (iconName) {
        case 'sunny':
            return baseSVG(animations + `
                <g class="sun-element">
                    <circle cx="50" cy="50" r="18" fill="#f1c40f" filter="drop-shadow(0 0 8px #f39c12)"/>
                    <g stroke="#f1c40f" stroke-width="4" stroke-linecap="round">
                        <line x1="50" y1="20" x2="50" y2="10" />
                        <line x1="50" y1="80" x2="50" y2="90" />
                        <line x1="20" y1="50" x2="10" y2="50" />
                        <line x1="80" y1="50" x2="90" y2="50" />
                        <line x1="28.8" y1="28.8" x2="21.7" y2="21.7" />
                        <line x1="71.2" y1="71.2" x2="78.3" y2="78.3" />
                        <line x1="28.8" y1="71.2" x2="21.7" y2="78.3" />
                        <line x1="71.2" y1="28.8" x2="78.3" y2="21.7" />
                    </g>
                </g>
            `);
            
        case 'moon':
            return baseSVG(animations + `
                <path class="moon-element" d="M40,25 A25,25 0 1,0 75,60 A18,18 0 1,1 40,25 Z" fill="#ecf0f1" filter="drop-shadow(0 0 10px rgba(236, 240, 241, 0.45))"/>
                <circle cx="25" cy="30" r="1" fill="#fff" opacity="0.85" />
                <circle cx="70" cy="25" r="1.5" fill="#fff" opacity="0.6" />
                <circle cx="65" cy="70" r="1" fill="#fff" opacity="0.9" />
            `);

        case 'cloudy-sun':
            return baseSVG(animations + `
                <g class="sun-element" opacity="0.9">
                    <circle cx="65" cy="40" r="12" fill="#f1c40f"/>
                    <g stroke="#f1c40f" stroke-width="3" stroke-linecap="round">
                        <line x1="65" y1="20" x2="65" y2="14" />
                        <line x1="65" y1="60" x2="65" y2="66" />
                        <line x1="45" y1="40" x2="39" y2="40" />
                        <line x1="85" y1="40" x2="91" y2="40" />
                    </g>
                </g>
                <path class="cloud-front" d="M30,65 A16,16 0 0,1 42,38 A20,20 0 0,1 78,44 A15,15 0 0,1 85,65 Z" fill="#eceff1" filter="drop-shadow(0 6px 12px rgba(0,0,0,0.18))"/>
            `);

        case 'cloudy-moon':
            return baseSVG(animations + `
                <path class="moon-element" d="M60,30 A18,18 0 1,0 85,55 A13,13 0 1,1 60,30 Z" fill="#ecf0f1" opacity="0.95"/>
                <path class="cloud-front" d="M25,65 A16,16 0 0,1 37,38 A20,20 0 0,1 73,44 A15,15 0 0,1 80,65 Z" fill="#b0bec5" filter="drop-shadow(0 6px 12px rgba(0,0,0,0.22))"/>
            `);

        case 'overcast':
            return baseSVG(animations + `
                <path class="cloud-back" d="M40,55 A15,15 0 0,1 50,28 A18,18 0 0,1 80,35 A13,13 0 0,1 85,55 Z" fill="#90a4ae" opacity="0.75"/>
                <path class="cloud-front" d="M25,65 A16,16 0 0,1 37,38 A20,20 0 0,1 73,44 A15,15 0 0,1 80,65 Z" fill="#cfd8dc" filter="drop-shadow(0 6px 15px rgba(0,0,0,0.18))"/>
            `);

        case 'fog':
            return baseSVG(animations + `
                <path class="cloud-front" d="M30,50 A16,16 0 0,1 42,23 A20,20 0 0,1 78,29 A15,15 0 0,1 85,50 Z" fill="#eceff1" opacity="0.65"/>
                <g stroke="#ffffff" stroke-width="4" stroke-linecap="round" class="fog-line">
                    <line x1="25" y1="60" x2="75" y2="60" style="animation-delay: 0s" />
                    <line x1="20" y1="70" x2="80" y2="70" style="animation-delay: 1.5s" />
                    <line x1="30" y1="80" x2="70" y2="80" style="animation-delay: 0.7s" />
                </g>
            `);

        case 'drizzle':
            return baseSVG(animations + `
                <path class="cloud-front" d="M25,55 A16,16 0 0,1 37,28 A20,20 0 0,1 73,34 A15,15 0 0,1 80,55 Z" fill="#b0bec5"/>
                <g stroke="#54a0ff" stroke-width="3" stroke-linecap="round">
                    <line x1="35" y1="65" x2="31" y2="76" class="rain-drop-svg" style="animation-delay: 0s" />
                    <line x1="50" y1="65" x2="46" y2="76" class="rain-drop-svg" style="animation-delay: 0.5s" />
                    <line x1="65" y1="65" x2="61" y2="76" class="rain-drop-svg" style="animation-delay: 0.2s" />
                </g>
            `);

        case 'rain':
            return baseSVG(animations + `
                <path class="cloud-back" d="M40,48 A15,15 0 0,1 50,21 A18,18 0 0,1 80,28 A13,13 0 0,1 85,48 Z" fill="#78909c" opacity="0.8"/>
                <path class="cloud-front" d="M25,55 A16,16 0 0,1 37,28 A20,20 0 0,1 73,34 A15,15 0 0,1 80,55 Z" fill="#cfd8dc" filter="drop-shadow(0 6px 12px rgba(0,0,0,0.18))"/>
                <g stroke="#2980b9" stroke-width="3.5" stroke-linecap="round">
                    <line x1="35" y1="65" x2="29" y2="82" class="rain-drop-svg" style="animation-delay: 0.1s" />
                    <line x1="48" y1="67" x2="42" y2="84" class="rain-drop-svg" style="animation-delay: 0.6s" />
                    <line x1="62" y1="65" x2="56" y2="82" class="rain-drop-svg" style="animation-delay: 0.3s" />
                </g>
            `);

        case 'rain-heavy':
            return baseSVG(animations + `
                <path class="cloud-back" d="M40,48 A15,15 0 0,1 50,21 A18,18 0 0,1 80,28 A13,13 0 0,1 85,48 Z" fill="#546e7a" opacity="0.9"/>
                <path class="cloud-front" d="M25,55 A16,16 0 0,1 37,28 A20,20 0 0,1 73,34 A15,15 0 0,1 80,55 Z" fill="#90a4ae" filter="drop-shadow(0 6px 15px rgba(0,0,0,0.22))"/>
                <g stroke="#1c5a7f" stroke-width="4.5" stroke-linecap="round">
                    <line x1="32" y1="65" x2="24" y2="84" class="rain-drop-svg" style="animation-duration: 0.9s; animation-delay: 0s" />
                    <line x1="42" y1="67" x2="34" y2="86" class="rain-drop-svg" style="animation-duration: 0.8s; animation-delay: 0.3s" />
                    <line x1="52" y1="65" x2="44" y2="84" class="rain-drop-svg" style="animation-duration: 0.7s; animation-delay: 0.1s" />
                    <line x1="65" y1="66" x2="57" y2="85" class="rain-drop-svg" style="animation-duration: 1s; animation-delay: 0.5s" />
                </g>
            `);

        case 'showers':
            return baseSVG(animations + `
                <g class="sun-element" opacity="0.7">
                    <circle cx="65" cy="35" r="10" fill="#f1c40f"/>
                </g>
                <path class="cloud-front" d="M25,55 A16,16 0 0,1 37,28 A20,20 0 0,1 73,34 A15,15 0 0,1 80,55 Z" fill="#b0bec5"/>
                <g stroke="#2980b9" stroke-width="3" stroke-linecap="round">
                    <line x1="38" y1="65" x2="34" y2="80" class="rain-drop-svg" style="animation-delay: 0.1s" />
                    <line x1="50" y1="65" x2="46" y2="80" class="rain-drop-svg" style="animation-delay: 0.5s" />
                    <line x1="62" y1="65" x2="58" y2="80" class="rain-drop-svg" style="animation-delay: 0.3s" />
                </g>
            `);

        case 'snow':
            return baseSVG(animations + `
                <path class="cloud-front" d="M25,55 A16,16 0 0,1 37,28 A20,20 0 0,1 73,34 A15,15 0 0,1 80,55 Z" fill="#b0bec5"/>
                <g fill="#ffffff">
                    <circle cx="35" cy="65" r="3" class="snow-flake-svg" style="animation-delay: 0.1s" />
                    <circle cx="48" cy="68" r="2.5" class="snow-flake-svg" style="animation-delay: 0.8s" />
                    <circle cx="62" cy="65" r="3.2" class="snow-flake-svg" style="animation-delay: 0.3s" />
                </g>
            `);

        case 'snow-heavy':
            return baseSVG(animations + `
                <path class="cloud-back" d="M40,48 A15,15 0 0,1 50,21 A18,18 0 0,1 80,28 A13,13 0 0,1 85,48 Z" fill="#78909c" opacity="0.8"/>
                <path class="cloud-front" d="M25,55 A16,16 0 0,1 37,28 A20,20 0 0,1 73,34 A15,15 0 0,1 80,55 Z" fill="#cfd8dc"/>
                <g fill="#ffffff">
                    <circle cx="32" cy="65" r="3.5" class="snow-flake-svg" style="animation-duration: 1.5s; animation-delay: 0s" />
                    <circle cx="42" cy="67" r="2.5" class="snow-flake-svg" style="animation-duration: 1.8s; animation-delay: 0.5s" />
                    <circle cx="52" cy="65" r="3.8" class="snow-flake-svg" style="animation-duration: 1.4s; animation-delay: 0.2s" />
                    <circle cx="65" cy="66" r="3" class="snow-flake-svg" style="animation-duration: 2s; animation-delay: 0.7s" />
                </g>
            `);

        case 'thunderstorm':
            return baseSVG(animations + `
                <path class="cloud-back" d="M40,48 A15,15 0 0,1 50,21 A18,18 0 0,1 80,28 A13,13 0 0,1 85,48 Z" fill="#37474f" opacity="0.9"/>
                <path class="cloud-front" d="M25,55 A16,16 0 0,1 37,28 A20,20 0 0,1 73,34 A15,15 0 0,1 80,55 Z" fill="#546e7a" filter="drop-shadow(0 6px 15px rgba(0,0,0,0.25))"/>
                <polygon points="46,55 36,70 45,70 41,85 53,68 44,68" fill="#f1c40f" class="lightning-bolt" filter="drop-shadow(0 0 6px #f39c12)"/>
                <g stroke="#37474f" stroke-width="2.5" stroke-linecap="round">
                    <line x1="33" y1="65" x2="29" y2="78" class="rain-drop-svg" style="animation-delay: 0.1s" />
                    <line x1="58" y1="65" x2="54" y2="78" class="rain-drop-svg" style="animation-delay: 0.4s" />
                </g>
            `);

        default:
            return baseSVG(`<circle cx="50" cy="50" r="20" fill="gray" />`);
    }
}

// Static inline SVGs for forecast lists
function getStaticSVG(iconName, isDay = 1) {
    if (!isDay && iconName === 'sunny') iconName = 'moon';
    
    switch(iconName) {
        case 'sunny':
            return `<svg viewBox="0 0 24 24" fill="none" stroke="#f1c40f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
        case 'moon':
            return `<svg viewBox="0 0 24 24" fill="none" stroke="#f1c40f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
        case 'cloudy-sun':
            return `<svg viewBox="0 0 24 24" fill="none" stroke="#dfe6e9" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon"><path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41"/><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`;
        case 'cloudy-moon':
            return `<svg viewBox="0 0 24 24" fill="none" stroke="#b0bec5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`;
        case 'overcast':
        case 'fog':
            return `<svg viewBox="0 0 24 24" fill="none" stroke="#cfd8dc" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`;
        case 'drizzle':
        case 'rain':
        case 'showers':
        case 'rain-heavy':
            return `<svg viewBox="0 0 24 24" fill="none" stroke="#54a0ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6M8 14v6M12 16v6"/></svg>`;
        case 'snow':
        case 'snow-heavy':
            return `<svg viewBox="0 0 24 24" fill="none" stroke="#74b9ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon"><path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"/><path d="M8 16h.01M8 20h.01M12 18h.01M12 22h.01M16 16h.01M16 20h.01"/></svg>`;
        case 'thunderstorm':
            return `<svg viewBox="0 0 24 24" fill="none" stroke="#f1c40f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide-icon"><path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 8.58"/><path d="m13 11-4 6h6l-4 6"/></svg>`;
        default:
            return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="lucide-icon"><circle cx="12" cy="12" r="10"/></svg>`;
    }
}

// --- Dynamic Parallax Particle Generator ---
function activateAmbientEffects(weatherClass, isDay) {
    const container = document.getElementById('ambient-container');
    container.innerHTML = ''; // Clean up
    
    // Stop storm lighting loop if active
    if (window.lightningInterval) {
        clearInterval(window.lightningInterval);
        window.lightningInterval = null;
    }

    // Always inject the Colourship animated gradient mesh blobs
    const blob1 = document.createElement('div');
    blob1.className = 'ambient-blob blob-1';
    const blob2 = document.createElement('div');
    blob2.className = 'ambient-blob blob-2';
    const blob3 = document.createElement('div');
    blob3.className = 'ambient-blob blob-3';
    container.appendChild(blob1);
    container.appendChild(blob2);
    container.appendChild(blob3);

    // Weather particles rendering with parallax depth layers
    if (weatherClass === 'rainy' || weatherClass === 'stormy') {
        const dropCount = weatherClass === 'stormy' ? 100 : 75;
        for (let i = 0; i < dropCount; i++) {
            const drop = document.createElement('div');
            // 50% chance of background parallax particle (smaller, slower, faint)
            const isBack = Math.random() > 0.5;
            drop.classList.add(isBack ? 'rain-drop-back' : 'rain-drop');
            drop.style.left = `${Math.random() * 100}vw`;
            drop.style.top = `${Math.random() * -80}px`;
            
            const height = isBack ? (10 + Math.random() * 12) : (18 + Math.random() * 22);
            drop.style.height = `${height}px`;
            drop.style.animationDelay = `${Math.random() * 2}s`;
            
            const duration = isBack ? (0.8 + Math.random() * 0.5) : (0.5 + Math.random() * 0.3);
            drop.style.animationDuration = `${duration}s`;
            container.appendChild(drop);
        }
        
        if (weatherClass === 'stormy') {
            const flash = document.createElement('div');
            flash.classList.add('lightning-strike');
            container.appendChild(flash);
            
            window.lightningInterval = setInterval(() => {
                if (Math.random() > 0.45) {
                    flash.style.opacity = '1';
                    setTimeout(() => { flash.style.opacity = '0'; }, 40);
                    setTimeout(() => {
                        if (Math.random() > 0.5) {
                            flash.style.opacity = '1';
                            setTimeout(() => { flash.style.opacity = '0'; }, 20);
                        }
                    }, 140);
                }
            }, 6000);
        }
    } else if (weatherClass === 'snowy') {
        const flakeCount = 55;
        for (let i = 0; i < flakeCount; i++) {
            const flake = document.createElement('div');
            const isBack = Math.random() > 0.5;
            flake.classList.add(isBack ? 'snow-flake-back' : 'snow-flake');
            
            const size = isBack ? (1.5 + Math.random() * 2) : (3 + Math.random() * 4.5);
            flake.style.width = `${size}px`;
            flake.style.height = `${size}px`;
            flake.style.left = `${Math.random() * 100}vw`;
            flake.style.top = `${Math.random() * -30}px`;
            flake.style.animationDelay = `${Math.random() * 6}s`;
            
            const duration = isBack ? (4 + Math.random() * 4) : (2.5 + Math.random() * 3);
            flake.style.animationDuration = `${duration}s`;
            flake.style.animationName = 'snowfall, sway';
            flake.style.animationTimingFunction = 'linear, ease-in-out';
            flake.style.animationIterationCount = 'infinite, infinite';
            container.appendChild(flake);
        }
    } else if (weatherClass === 'clear-night') {
        const starCount = 65;
        for (let i = 0; i < starCount; i++) {
            const star = document.createElement('div');
            star.classList.add('star');
            const size = 1 + Math.random() * 2;
            star.style.width = `${size}px`;
            star.style.height = `${size}px`;
            star.style.left = `${Math.random() * 100}vw`;
            star.style.top = `${Math.random() * 100}vh`;
            star.style.animationDuration = `${2.5 + Math.random() * 3.5}s`;
            star.style.animationDelay = `${Math.random() * 3}s`;
            container.appendChild(star);
        }
    } else if (weatherClass === 'cloudy') {
        const cloudCount = 4;
        for (let i = 0; i < cloudCount; i++) {
            const cloud = document.createElement('div');
            cloud.classList.add('cloud-overlay');
            const size = 260 + Math.random() * 240;
            cloud.style.width = `${size}px`;
            cloud.style.height = `${size * 0.55}px`;
            cloud.style.top = `${Math.random() * 45}vh`;
            cloud.style.animationDuration = `${110 + Math.random() * 100}s`;
            cloud.style.animationDelay = `${Math.random() * -100}s`;
            container.appendChild(cloud);
        }
    }
}

// --- API Helpers ---

async function fetchWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Weather API request failed");
    return await response.json();
}

async function searchCities(query) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Geocoding API request failed");
    const data = await response.json();
    return data.results || [];
}

// --- UI Render Updates ---

function setSkeletonState(isActive) {
    const overlays = document.getElementById('loading-overlay');
    if (isActive) {
        overlays.classList.remove('hidden');
        document.querySelectorAll('.dashboard-grid .card').forEach(card => {
            if (!card.classList.contains('recents-card')) {
                card.classList.add('shimmer-active');
            }
        });
    } else {
        overlays.classList.add('hidden');
        document.querySelectorAll('.dashboard-grid .card').forEach(card => {
            card.classList.remove('shimmer-active');
        });
    }
}

function formatTemp(celsiusVal) {
    if (state.units === 'imperial') {
        return Math.round((celsiusVal * 9/5) + 32);
    }
    return Math.round(celsiusVal);
}

function formatWindSpeed(kmhVal) {
    if (state.units === 'imperial') {
        return `${Math.round(kmhVal * 0.621371)} mph`;
    }
    return `${Math.round(kmhVal)} km/h`;
}

function getUVLevel(uvVal) {
    if (uvVal <= 2) return { text: 'Low', desc: 'Minimal risk of sun damage.' };
    if (uvVal <= 5) return { text: 'Moderate', desc: 'Use sunscreen & wear a hat.' };
    if (uvVal <= 7) return { text: 'High', desc: 'Protection essential. Limit midday sun.' };
    if (uvVal <= 10) return { text: 'Very High', desc: 'Avoid exposure. Extra precautions.' };
    return { text: 'Extreme', desc: 'Take all precautions. Avoid outside.' };
}

/**
 * Render the Bezier curve chart
 */
function renderTemperatureChart(hourlyTemps, currentHourIndex) {
    const wrapper = document.getElementById('hourly-chart-wrapper');
    wrapper.innerHTML = '';
    
    const width = 900;
    const height = 130;
    const padding = 20;
    const usableHeight = height - padding * 2;
    
    const dataPoints = hourlyTemps.slice(currentHourIndex, currentHourIndex + 24);
    const convertedTemps = dataPoints.map(t => formatTemp(t));
    
    const minTemp = Math.min(...convertedTemps);
    const maxTemp = Math.max(...convertedTemps);
    const tempRange = (maxTemp - minTemp) || 1;
    
    const points = dataPoints.map((temp, index) => {
        const displayTemp = formatTemp(temp);
        const x = (index * (width / 24)) + (width / 48);
        const y = padding + usableHeight - ((displayTemp - minTemp) / tempRange * usableHeight);
        return { x, y, temp: displayTemp };
    });
    
    // Curved line string
    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const current = points[i];
        const next = points[i + 1];
        const controlX1 = current.x + (width / 48);
        const controlY1 = current.y;
        const controlX2 = next.x - (width / 48);
        const controlY2 = next.y;
        pathD += ` C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${next.x} ${next.y}`;
    }
    
    const areaD = `${pathD} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;
    
    // Grid horizontal references
    let gridLinesHTML = '';
    const midTemp = minTemp + tempRange / 2;
    [minTemp, midTemp, maxTemp].forEach(t => {
        const y = padding + usableHeight - ((t - minTemp) / tempRange * usableHeight);
        gridLinesHTML += `<line class="chart-grid-line" x1="0" y1="${y}" x2="${width}" y2="${y}" stroke-dasharray="3,3" />`;
    });

    const activeAccentColor = document.body.classList.contains('weather-snowy') ? '#2575fc' : 'var(--accent-color)';

    const svgHTML = `
        <svg viewBox="0 0 ${width} ${height}" class="chart-svg">
            <defs>
                <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="${activeAccentColor}" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="${activeAccentColor}" stop-opacity="0.0" />
                </linearGradient>
            </defs>
            ${gridLinesHTML}
            <path class="chart-area" d="${areaD}" />
            <path class="chart-line" d="${pathD}" style="stroke: ${activeAccentColor}" />
            ${points.map(p => `
                <g class="chart-node">
                    <circle class="chart-point" cx="${p.x}" cy="${p.y}" r="4" style="stroke: ${activeAccentColor}"/>
                    <text class="chart-label" x="${p.x}" y="${p.y - 10}">${p.temp}°</text>
                </g>
            `).join('')}
        </svg>
    `;
    
    wrapper.innerHTML = svgHTML;
}

/**
 * Render the whole Dashboard with fresh state.weatherData
 */
function renderDashboard() {
    const data = state.weatherData;
    if (!data) return;
    
    // Current Index Calculations
    const currentHourIndex = new Date(data.current.time).getHours();
    
    // interpret WMO
    const wmoObj = WMO_CODES[data.current.weather_code] || { name: 'Unknown', class: 'clear-day', icon: 'sunny' };
    
    // Day vs Night gradient checks
    const isDay = data.current.is_day;
    let weatherClass = wmoObj.class;
    if (weatherClass === 'clear-day' && !isDay) {
        weatherClass = 'clear-night';
    }
    
    document.body.className = `weather-${weatherClass}`;
    
    // Spawns parallax overlays
    activateAmbientEffects(weatherClass, isDay);
    
    // Dynamic Accent config
    if (weatherClass === 'snowy') {
        document.documentElement.style.setProperty('--accent-color', '#2575fc');
    } else if (weatherClass === 'stormy') {
        document.documentElement.style.setProperty('--accent-color', '#9b59b6');
    } else if (weatherClass === 'clear-day') {
        document.documentElement.style.setProperty('--accent-color', '#f1c40f');
    } else {
        document.documentElement.style.setProperty('--accent-color', '#38ef7d');
    }

    // Populate Headers
    document.getElementById('location-name').innerText = `${state.currentLocation.name}`;
    document.getElementById('weather-description').innerText = wmoObj.name;
    
    const formattedDate = new Date(data.current.time).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    document.getElementById('current-date').innerText = formattedDate;
    
    // Current temp
    document.getElementById('current-temp').innerText = formatTemp(data.current.temperature_2m);
    document.getElementById('hero-high').innerText = `${formatTemp(data.daily.temperature_2m_max[0])}°`;
    document.getElementById('hero-low').innerText = `${formatTemp(data.daily.temperature_2m_min[0])}°`;
    
    // Dynamic Hero SVG
    const heroIconContainer = document.getElementById('hero-weather-icon');
    heroIconContainer.innerHTML = getAnimatedSVG(wmoObj.icon, isDay);
    
    // Feels Like Card
    const feelsTemp = data.current.apparent_temperature;
    document.getElementById('metric-feel').innerText = formatTemp(feelsTemp);
    const feelDiff = Math.abs(data.current.temperature_2m - feelsTemp);
    if (feelDiff < 1.5) {
        document.getElementById('feel-desc').innerText = "Similar to the actual temperature.";
    } else if (feelsTemp < data.current.temperature_2m) {
        document.getElementById('feel-desc').innerText = "Wind chill is making it feel cooler.";
    } else {
        document.getElementById('feel-desc').innerText = "Humidity is making it feel warmer.";
    }
    
    // Humidity radial
    const humidity = Math.round(data.current.relative_humidity_2m);
    document.getElementById('metric-humidity').innerText = `${humidity}%`;
    const humFill = document.getElementById('humidity-gauge-fill');
    const humOffset = 251.2 - (humidity / 100) * 251.2;
    humFill.style.strokeDashoffset = humOffset;
    
    // Dew Point
    const T = data.current.temperature_2m;
    const RH = humidity;
    const dewPoint = T - ((100 - RH)/5);
    document.getElementById('humidity-desc').innerText = `The dew point is ${formatTemp(dewPoint)}° right now.`;
    
    // Wind compass
    const windSpeed = data.current.wind_speed_10m;
    const windDir = data.current.wind_direction_10m;
    document.getElementById('metric-wind-speed').innerText = formatWindSpeed(windSpeed).split(' ')[0];
    document.getElementById('wind-unit').innerText = formatWindSpeed(windSpeed).split(' ').slice(1).join(' ');
    
    const windNeedle = document.getElementById('wind-needle');
    windNeedle.style.setProperty('--wind-direction', `${windDir}deg`);
    
    let dirText = 'North';
    if (windDir > 22.5 && windDir <= 67.5) dirText = 'North-East';
    else if (windDir > 67.5 && windDir <= 112.5) dirText = 'East';
    else if (windDir > 112.5 && windDir <= 157.5) dirText = 'South-East';
    else if (windDir > 157.5 && windDir <= 202.5) dirText = 'South';
    else if (windDir > 202.5 && windDir <= 247.5) dirText = 'South-West';
    else if (windDir > 247.5 && windDir <= 292.5) dirText = 'West';
    else if (windDir > 292.5 && windDir <= 337.5) dirText = 'North-West';
    document.getElementById('metric-wind-dir').innerText = `Blowing from ${dirText}`;
    
    // UV index card
    const uvVal = Math.round(data.daily.uv_index_max[0]);
    document.getElementById('metric-uv').innerText = uvVal;
    const uvInfo = getUVLevel(uvVal);
    document.getElementById('uv-level').innerText = uvInfo.text;
    document.getElementById('uv-desc').innerText = uvInfo.desc;
    const uvThumb = document.getElementById('uv-thumb');
    uvThumb.style.left = `${Math.min(100, (uvVal / 11) * 100)}%`;
    
    // Sun arc card
    const nowTime = new Date().getTime();
    const sunriseTime = new Date(data.daily.sunrise[0]).getTime();
    const sunsetTime = new Date(data.daily.sunset[0]).getTime();
    
    const cleanTimeStr = (isoString) => {
        return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    
    document.getElementById('metric-sunrise').innerText = cleanTimeStr(data.daily.sunrise[0]);
    document.getElementById('metric-sunset').innerText = cleanTimeStr(data.daily.sunset[0]);
    
    const arcFill = document.getElementById('sun-arc-fill');
    const sunIndicator = document.getElementById('sun-arc-indicator');
    
    if (nowTime > sunriseTime && nowTime < sunsetTime) {
        const totalDuration = sunsetTime - sunriseTime;
        const elapsed = nowTime - sunriseTime;
        const percent = elapsed / totalDuration;
        
        arcFill.style.strokeDashoffset = 141.4 - (percent * 141.4);
        
        const angle = Math.PI - (percent * Math.PI);
        const cx = 50 + 40 * Math.cos(angle);
        const cy = 45 - 40 * Math.sin(angle);
        
        sunIndicator.setAttribute('cx', cx);
        sunIndicator.setAttribute('cy', cy);
        sunIndicator.style.display = 'block';
    } else {
        arcFill.style.strokeDashoffset = 141.4;
        sunIndicator.style.display = 'none';
    }
    
    // Barometer card
    const pressure = Math.round(data.current.pressure_msl);
    document.getElementById('metric-pressure').innerText = pressure;
    const pressFill = document.getElementById('pressure-gauge-fill');
    const pressPercent = Math.max(0, Math.min(1, (pressure - 970) / (1050 - 970)));
    pressFill.style.strokeDashoffset = 110 - (pressPercent * 110);
    if (pressure > 1022) {
        document.getElementById('pressure-desc').innerText = "High pressure. Calm weather system.";
    } else if (pressure < 1009) {
        document.getElementById('pressure-desc').innerText = "Low pressure. Unsettled weather.";
    } else {
        document.getElementById('pressure-desc').innerText = "Normal atmospheric pressure.";
    }

    // Hourly Forecast Items
    const hourlySlider = document.getElementById('hourly-slider');
    hourlySlider.innerHTML = '';
    
    const hourlyTimes = data.hourly.time;
    const hourlyTemps = data.hourly.temperature_2m;
    const hourlyCodes = data.hourly.weather_code;
    const hourlyPops = data.hourly.precipitation_probability || [];
    
    for (let i = currentHourIndex; i < currentHourIndex + 24; i++) {
        const itemTime = new Date(hourlyTimes[i]);
        let hourLabel = itemTime.getHours();
        const ampm = hourLabel >= 12 ? 'PM' : 'AM';
        hourLabel = hourLabel % 12;
        hourLabel = hourLabel ? hourLabel : 12;
        const timeStr = i === currentHourIndex ? 'Now' : `${hourLabel} ${ampm}`;
        
        const hourWmo = WMO_CODES[hourlyCodes[i]] || { name: 'Clear', icon: 'sunny' };
        const popValue = hourlyPops[i] || 0;
        const isHourDay = (itemTime.getHours() > 5 && itemTime.getHours() < 20) ? 1 : 0;
        
        const itemEl = document.createElement('div');
        itemEl.classList.add('hourly-item');
        itemEl.innerHTML = `
            <span class="hourly-time">${timeStr}</span>
            <div class="hourly-icon">${getStaticSVG(hourWmo.icon, isHourDay)}</div>
            ${popValue > 15 ? `<span class="hourly-pop"><i data-lucide="umbrella" style="width:10px;height:10px;"></i>${popValue}%</span>` : ''}
            <span class="hourly-temp">${formatTemp(hourlyTemps[i])}°</span>
        `;
        hourlySlider.appendChild(itemEl);
    }
    
    // Curve Chart rendering
    renderTemperatureChart(hourlyTemps, currentHourIndex);
    
    // 7-Day Forecast Sidebar with Apple Range Indicators
    const dailyForecastList = document.getElementById('daily-forecast-list');
    dailyForecastList.innerHTML = '';
    
    const dailyMinTemps = data.daily.temperature_2m_min;
    const dailyMaxTemps = data.daily.temperature_2m_max;
    const dailyCodes = data.daily.weather_code;
    
    const weekMinTemp = Math.min(...dailyMinTemps);
    const weekMaxTemp = Math.max(...dailyMaxTemps);
    const weekTempRange = weekMaxTemp - weekMinTemp;
    
    for (let d = 0; d < 7; d++) {
        const dayDate = new Date(data.daily.time[d]);
        let dayName = dayDate.toLocaleDateString('en-US', { weekday: 'short' });
        if (d === 0) dayName = 'Today';
        
        const dayWmo = WMO_CODES[dailyCodes[d]] || { name: 'Clear', icon: 'sunny' };
        const dayMin = dailyMinTemps[d];
        const dayMax = dailyMaxTemps[d];
        
        const barLeft = weekTempRange ? ((dayMin - weekMinTemp) / weekTempRange) * 100 : 0;
        const barWidth = weekTempRange ? ((dayMax - dayMin) / weekTempRange) * 100 : 100;
        
        // Draw Today's current temp dot inside the slider bar
        let currentDotHTML = '';
        if (d === 0) {
            const curTemp = data.current.temperature_2m;
            const dayRange = dayMax - dayMin;
            const dotPct = dayRange ? ((curTemp - dayMin) / dayRange) * 100 : 50;
            const cappedDotPct = Math.max(0, Math.min(100, dotPct));
            currentDotHTML = `<div class="daily-temp-current-dot" style="left: ${cappedDotPct}%"></div>`;
        }
        
        const dailyItem = document.createElement('div');
        dailyItem.classList.add('daily-item');
        dailyItem.innerHTML = `
            <span class="daily-day">${dayName}</span>
            <div class="daily-weather-info">
                <div class="daily-icon">${getStaticSVG(dayWmo.icon, 1)}</div>
                <span class="daily-summary" title="${dayWmo.name}">${dayWmo.name}</span>
            </div>
            <div class="daily-temp-bar-container">
                <span class="daily-temp-min">${formatTemp(dayMin)}°</span>
                <div class="daily-temp-slider">
                    <div class="daily-temp-slider-fill" style="left: ${barLeft}%; width: ${barWidth}%">
                        ${currentDotHTML}
                    </div>
                </div>
                <span class="daily-temp-max">${formatTemp(dayMax)}°</span>
            </div>
        `;
        dailyForecastList.appendChild(dailyItem);
    }
    
    lucide.createIcons();
}

function showError(message) {
    const banner = document.getElementById('error-banner');
    document.getElementById('error-message').innerText = message;
    banner.classList.remove('hidden');
    setTimeout(() => { banner.classList.add('hidden'); }, 8000);
}

// --- Control Operations ---

async function loadWeatherData(lat, lon, locationDetails) {
    setSkeletonState(true);
    try {
        const weather = await fetchWeather(lat, lon);
        state.weatherData = weather;
        state.currentLocation = { ...locationDetails, lat, lon };
        
        // Store cache settings
        localStorage.setItem('weather_forecasting_last_location', JSON.stringify(state.currentLocation));
        
        updateRecents(state.currentLocation);
        renderDashboard();
    } catch (err) {
        console.error(err);
        showError(`Could not retrieve weather intelligence for ${locationDetails.name}.`);
    } finally {
        setSkeletonState(false);
    }
}

function updateRecents(location) {
    state.recents = state.recents.filter(item => 
        !(item.name.toLowerCase() === location.name.toLowerCase() && 
          item.country.toLowerCase() === location.country.toLowerCase())
    );
    
    state.recents.unshift({
        name: location.name,
        country: location.country,
        region: location.region,
        lat: location.lat,
        lon: location.lon
    });
    
    if (state.recents.length > 5) state.recents.pop();
    
    localStorage.setItem('weather_forecasting_recents', JSON.stringify(state.recents));
    renderRecentsList();
}

function renderRecentsList() {
    const listEl = document.getElementById('recent-locations');
    listEl.innerHTML = '';
    
    if (state.recents.length === 0) {
        listEl.innerHTML = `<span class="empty-recents">No search history yet</span>`;
        return;
    }
    
    state.recents.forEach(loc => {
        const tag = document.createElement('span');
        tag.classList.add('recent-tag');
        tag.innerHTML = `<i data-lucide="map-pin"></i> ${loc.name}, ${loc.country}`;
        tag.addEventListener('click', () => {
            loadWeatherData(loc.lat, loc.lon, loc);
        });
        listEl.appendChild(tag);
    });
    
    lucide.createIcons();
}

// --- Autocomplete Setup ---

function setupAutocomplete() {
    const searchInput = document.getElementById('search-input');
    const dropdown = document.getElementById('autocomplete-list');
    
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (state.searchDebounceTimer) clearTimeout(state.searchDebounceTimer);
        
        if (query.length < 3) {
            dropdown.classList.add('hidden');
            return;
        }
        
        state.searchDebounceTimer = setTimeout(async () => {
            try {
                const results = await searchCities(query);
                renderAutocompleteDropdown(results);
            } catch (err) {
                console.error("Failed suggestions query", err);
            }
        }, 300);
    });
    
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.add('hidden');
        }
    });
}

function renderAutocompleteDropdown(results) {
    const dropdown = document.getElementById('autocomplete-list');
    dropdown.innerHTML = '';
    
    if (results.length === 0) {
        dropdown.classList.add('hidden');
        return;
    }
    
    results.forEach(city => {
        const item = document.createElement('div');
        item.classList.add('autocomplete-item');
        
        const regionStr = city.admin1 ? `, ${city.admin1}` : '';
        const subtitle = `${city.country}${regionStr}`;
        
        item.innerHTML = `
            <span class="city-name">${city.name}</span>
            <span class="country-info">${subtitle}</span>
        `;
        
        item.addEventListener('click', () => {
            dropdown.classList.add('hidden');
            document.getElementById('search-input').value = '';
            
            loadWeatherData(city.latitude, city.longitude, {
                name: city.name,
                country: city.country,
                region: city.admin1 || ''
            });
        });
        
        dropdown.appendChild(item);
    });
    
    dropdown.classList.remove('hidden');
}

// --- Geolocation Locator ---
function setupGeolocation() {
    const locateBtn = document.getElementById('locate-btn');
    
    locateBtn.addEventListener('click', () => {
        if (!navigator.geolocation) {
            showError("Your browser doesn't support geolocation services.");
            return;
        }
        
        setSkeletonState(true);
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                
                try {
                    let locName = 'Current Location';
                    let country = 'GPS';
                    
                    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en`);
                    if (response.ok) {
                        const rData = await response.json();
                        locName = rData.address.city || rData.address.town || rData.address.village || rData.address.suburb || locName;
                        country = rData.address.country_code ? rData.address.country_code.toUpperCase() : country;
                    }
                    
                    loadWeatherData(lat, lon, {
                        name: locName,
                        country: country,
                        region: 'Local'
                    });
                } catch (err) {
                    loadWeatherData(lat, lon, {
                        name: "My Location",
                        country: "GPS",
                        region: ""
                    });
                }
            },
            (err) => {
                setSkeletonState(false);
                let message = "Could not identify GPS coordinates.";
                if (err.code === err.PERMISSION_DENIED) {
                    message = "GPS permission denied. Please allow location access.";
                }
                showError(message);
            },
            { enableHighAccuracy: true, timeout: 8000 }
        );
    });
}

// --- App Initialization Setup ---
document.addEventListener('DOMContentLoaded', () => {
    setupAutocomplete();
    setupGeolocation();
    
    document.getElementById('error-close-btn').addEventListener('click', () => {
        document.getElementById('error-banner').classList.add('hidden');
    });
    
    const unitC = document.getElementById('unit-c');
    const unitF = document.getElementById('unit-f');
    
    if (state.units === 'imperial') {
        unitC.classList.remove('active');
        unitF.classList.add('active');
    }
    
    unitC.addEventListener('click', () => {
        if (state.units === 'metric') return;
        state.units = 'metric';
        localStorage.setItem('weather_forecasting_units', 'metric');
        unitC.classList.add('active');
        unitF.classList.remove('active');
        renderDashboard();
    });
    
    unitF.addEventListener('click', () => {
        if (state.units === 'imperial') return;
        state.units = 'imperial';
        localStorage.setItem('weather_forecasting_units', 'imperial');
        unitF.classList.add('active');
        unitC.classList.remove('active');
        renderDashboard();
    });
    
    renderRecentsList();
    loadWeatherData(
        state.currentLocation.lat,
        state.currentLocation.lon,
        state.currentLocation
    );
});
