// ================================================
// GEOVISION - Main JavaScript
// ================================================

// Global State Management
const state = {
    map: null,
    currentLocation: null,
    is3DMode: false,
    hazardsEnabled: true,
    markers: [],
    chatHistory: [],
    selectedLocationData: null,
    userLocation: { lat: 14.5995, lng: 120.9842 }, // Manila default
};

// Philippines Volcanoes Data (PHIVOLCS-style)
const philippineVolcanoes = [
    { name: 'Mount Mayon', lat: 13.2577, lng: 123.6859, status: 'Active', lastEruption: '2018' },
    { name: 'Taal Volcano', lat: 14.0021, lng: 120.9937, status: 'Active', lastEruption: '2022' },
    { name: 'Mount Pinatubo', lat: 15.1300, lng: 120.3500, status: 'Active', lastEruption: '1991' },
    { name: 'Mount Bulusan', lat: 12.7700, lng: 124.0500, status: 'Active', lastEruption: '2017' },
    { name: 'Kanlaon Volcano', lat: 10.4120, lng: 123.1320, status: 'Active', lastEruption: '2020' },
    { name: 'Mount Hibok-Hibok', lat: 9.2030, lng: 124.6730, status: 'Active', lastEruption: '1953' },
];

// Philippine Fault Lines (simplified)
const philippineFaultLines = [
    { name: 'Philippine Fault - Luzon Segment', coordinates: [[16.5, 121.5], [14.5, 121.0], [12.5, 123.0]] },
    { name: 'Philippine Fault - Mindanao Segment', coordinates: [[10.0, 125.5], [8.0, 126.0], [6.5, 126.5]] },
    { name: 'Marikina Valley Fault', coordinates: [[14.8, 121.1], [14.5, 121.05], [14.2, 121.0]] },
];

// Hazard Zones Data
const hazardZones = {
    'Camarines Norte': {
        population: 620000,
        floodRisk: 'High',
        earthquakeRisk: 'Moderate',
        landslideRisk: 'High',
        infrastructureStatus: '40% Drainage Clogged',
        problems: [
            'Clogged and outdated drainage systems causing urban flooding',
            'Unstable slopes near rural roads leading to landslides',
            'Limited evacuation routes in coastal areas'
        ],
        solutions: [
            {
                problem: 'Clogged drainage systems',
                solution: 'Install larger pipes, trash traps, and permeable pavements',
                budget: '₱280 Million',
                timeline: '18 months',
                feasibility: 'High'
            },
            {
                problem: 'Unstable slopes',
                solution: 'Build retaining walls, re-vegetate with native species, install sensors',
                budget: '₱120 Million',
                timeline: '24 months',
                feasibility: 'High'
            },
            {
                problem: 'Limited evacuation routes',
                solution: 'Create 2 new paved routes to high ground with signage',
                budget: '₱95 Million',
                timeline: '12 months',
                feasibility: 'Very High'
            }
        ],
        nearestVolcano: 'Mount Mayon',
        volcanoDistance: 120,
        recentEarthquakes: [
            { magnitude: 5.2, distance: 85, depth: 15, date: '2025-01-15' }
        ]
    },
    // Add more locations as needed
};

// ================================================
// Initialization
// ================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('🌍 Initializing GeoVision Platform...');
    
    showLoading();
    
    // Initialize map after a short delay
    setTimeout(() => {
        initializeMap();
        initializeEventListeners();
        loadVolcanoMarkers();
        loadFaultLines();
        hideLoading();
        
        console.log('✅ GeoVision Platform Ready');
        
        // Show welcome alert
        setTimeout(() => {
            showAlert(
                'Welcome to GeoVision!',
                'Your comprehensive platform for infrastructure planning and disaster risk reduction. Click on any location to explore detailed hazard data and AI-powered solutions.',
                'info'
            );
        }, 1000);
    }, 1500);
});

// ================================================
// Map Initialization
// ================================================

function initializeMap() {
    // Initialize Leaflet map centered on Philippines
    state.map = L.map('map').setView([12.8797, 121.7740], 6);

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(state.map);

    // Add click event to map
    state.map.on('click', handleMapClick);

    console.log('✅ Map initialized');
}

// ================================================
// Event Listeners
// ================================================

function initializeEventListeners() {
    // Search input
    const searchInput = document.getElementById('globalSearch');
    if (searchInput) {
        searchInput.addEventListener('input', handleSearchInput);
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch(this.value);
            }
        });
    }

    // AI input
    const aiInput = document.getElementById('aiInput');
    if (aiInput) {
        aiInput.addEventListener('keypress', handleAIInputKeypress);
    }

    console.log('✅ Event listeners initialized');
}

// ================================================
// Search Functionality
// ================================================

function handleSearchInput(e) {
    const query = e.target.value.toLowerCase();
    const suggestionsDiv = document.getElementById('searchSuggestions');
    
    if (query.length < 2) {
        suggestionsDiv.classList.remove('active');
        return;
    }

    // Filter locations
    const locations = Object.keys(hazardZones).filter(loc => 
        loc.toLowerCase().includes(query)
    );

    if (locations.length > 0) {
        suggestionsDiv.innerHTML = locations.map(loc => 
            `<div class="suggestion-item" onclick="selectLocation('${loc}')">${loc}</div>`
        ).join('');
        suggestionsDiv.classList.add('active');
    } else {
        suggestionsDiv.classList.remove('active');
    }
}

function performSearch(query) {
    if (!query) return;
    
    showLoading();
    
    // Hide suggestions
    document.getElementById('searchSuggestions').classList.remove('active');
    
    // Check if location exists in our data
    const locationKey = Object.keys(hazardZones).find(key => 
        key.toLowerCase() === query.toLowerCase()
    );

    if (locationKey) {
        selectLocation(locationKey);
    } else {
        // Use geocoding for unknown locations
        geocodeAndDisplay(query);
    }
}

function selectLocation(locationName) {
    const data = hazardZones[locationName];
    if (!data) return;

    state.currentLocation = locationName;
    state.selectedLocationData = data;

    // Clear search
    document.getElementById('globalSearch').value = '';
    document.getElementById('searchSuggestions').classList.remove('active');

    // Update data panel
    displayLocationData(locationName, data);

    // Center map on location (you would have coordinates in real data)
    // For demo, we'll use approximate coordinates
    const coordinates = getLocationCoordinates(locationName);
    if (coordinates) {
        state.map.setView(coordinates, 11);
        addLocationMarker(coordinates, locationName);
    }

    hideLoading();
}

function getLocationCoordinates(locationName) {
    // In production, this would query a database
    const coords = {
        'Camarines Norte': [14.1297, 122.7540]
    };
    return coords[locationName] || null;
}

// ================================================
// Map Interaction
// ================================================

function handleMapClick(e) {
    const { lat, lng } = e.latlng;
    
    console.log(`📍 Map clicked: ${lat}, ${lng}`);
    
    // Reverse geocode to get location info
    reverseGeocode(lat, lng);
}

function addLocationMarker(coords, name) {
    // Clear existing markers
    state.markers.forEach(marker => state.map.removeLayer(marker));
    state.markers = [];

    // Add new marker
    const marker = L.marker(coords).addTo(state.map);
    marker.bindPopup(`<b>${name}</b><br>Click for detailed analysis`).openPopup();
    
    state.markers.push(marker);
}

// ================================================
// Volcano and Fault Line Visualization
// ================================================

function loadVolcanoMarkers() {
    philippineVolcanoes.forEach(volcano => {
        const volcanoIcon = L.divIcon({
            html: `<div style="background: #ef4444; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3); font-size: 1.2rem;">🌋</div>`,
            className: 'volcano-marker',
            iconSize: [30, 30]
        });

        const marker = L.marker([volcano.lat, volcano.lng], { icon: volcanoIcon })
            .addTo(state.map)
            .bindPopup(`
                <div style="min-width: 200px;">
                    <h4 style="margin: 0 0 8px 0; color: #ef4444;">🌋 ${volcano.name}</h4>
                    <p style="margin: 4px 0;"><strong>Status:</strong> ${volcano.status}</p>
                    <p style="margin: 4px 0;"><strong>Last Eruption:</strong> ${volcano.lastEruption}</p>
                    <button onclick="getVolcanoDetails('${volcano.name}')" style="margin-top: 8px; padding: 6px 12px; background: #ef4444; color: white; border: none; border-radius: 4px; cursor: pointer;">More Info</button>
                </div>
            `);
        
        state.markers.push(marker);
    });

    console.log('✅ Volcano markers loaded');
}

function loadFaultLines() {
    philippineFaultLines.forEach(fault => {
        const polyline = L.polyline(fault.coordinates, {
            color: '#dc2626',
            weight: 3,
            opacity: 0.7,
            dashArray: '10, 10'
        }).addTo(state.map);

        polyline.bindPopup(`<strong>${fault.name}</strong><br>Major seismic fault line`);
        
        state.markers.push(polyline);
    });

    console.log('✅ Fault lines loaded');
}

// ================================================
// Location Data Display
// ================================================

function displayLocationData(locationName, data) {
    const panel = document.getElementById('dataPanel');
    const titleEl = document.getElementById('locationTitle');
    const badgeEl = document.getElementById('locationBadge');
    const contentEl = document.getElementById('dataPanelContent');

    // Update title
    titleEl.textContent = locationName;
    badgeEl.classList.remove('hidden');

    // Build content HTML
    const html = `
        <div class="data-section">
            <div class="section-header">
                <span class="section-icon">📊</span>
                <h3>Key Metrics</h3>
            </div>
            <div class="metrics-grid">
                <div class="metric-card">
                    <div class="metric-label">Population</div>
                    <div class="metric-value">${data.population.toLocaleString()}</div>
                </div>
                <div class="metric-card">
                    <div class="metric-label">Flood Risk</div>
                    <div class="metric-value">
                        <span class="risk-indicator ${data.floodRisk.toLowerCase()}">${data.floodRisk}</span>
                    </div>
                </div>
                <div class="metric-card">
                    <div class="metric-label">Earthquake Risk</div>
                    <div class="metric-value">
                        <span class="risk-indicator ${data.earthquakeRisk.toLowerCase()}">${data.earthquakeRisk}</span>
                    </div>
                </div>
                <div class="metric-card">
                    <div class="metric-label">Infrastructure</div>
                    <div class="metric-value" style="font-size: 1rem;">${data.infrastructureStatus}</div>
                </div>
            </div>
        </div>

        <div class="data-section">
            <div class="section-header">
                <span class="section-icon">🌋</span>
                <h3>Geological Hazards (PHIVOLCS Data)</h3>
            </div>
            <ul class="info-list">
                <li>
                    <span class="info-label">Nearest Volcano:</span>
                    <span class="info-value">${data.nearestVolcano}</span>
                </li>
                <li>
                    <span class="info-label">Distance:</span>
                    <span class="info-value">${data.volcanoDistance} km</span>
                </li>
                ${data.recentEarthquakes.map(eq => `
                    <li>
                        <span class="info-label">Recent Earthquake:</span>
                        <span class="info-value">M${eq.magnitude}, ${eq.distance}km away, ${eq.depth}km deep</span>
                    </li>
                `).join('')}
            </ul>
        </div>

        <div class="data-section">
            <div class="section-header">
                <span class="section-icon">⚠️</span>
                <h3>Identified Problems</h3>
            </div>
            <ul class="info-list">
                ${data.problems.map(problem => `
                    <li>
                        <span class="info-value">• ${problem}</span>
                    </li>
                `).join('')}
            </ul>
        </div>

        <div class="data-section">
            <div class="section-header">
                <span class="section-icon">💡</span>
                <h3>Proposed Solutions</h3>
            </div>
            <table class="solutions-table">
                <thead>
                    <tr>
                        <th>Problem</th>
                        <th>Solution</th>
                        <th>Budget</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.solutions.map((sol, idx) => `
                        <tr>
                            <td>${sol.problem}</td>
                            <td>${sol.solution}</td>
                            <td class="budget-cell">${sol.budget}</td>
                            <td>
                                <button class="view-3d-btn" onclick="view3DModel(${idx})">
                                    View 3D Model
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    contentEl.innerHTML = html;
    
    // Send notification to AI
    addAISystemMessage(`Location data loaded for ${locationName}. You can now ask me questions about this area.`);
}

// ================================================
// AI Chat Functionality
// ================================================

function handleAIInputKeypress(event) {
    if (event.key === 'Enter') {
        sendAIMessage();
    }
}

function sendAIMessage() {
    const input = document.getElementById('aiInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Clear input
    input.value = '';
    
    // Add user message to chat
    addUserMessage(message);
    
    // Show typing indicator
    showTypingIndicator();
    
    // Generate AI response
    setTimeout(() => {
        const response = generateAIResponse(message);
        hideTypingIndicator();
        addAIMessage(response);
    }, 1500);
}

function askAI(question) {
    document.getElementById('aiInput').value = question;
    sendAIMessage();
}

function addUserMessage(message) {
    const container = document.getElementById('chatContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'chat-message message-user';
    messageDiv.innerHTML = `
        <div class="message-content">
            ${escapeHtml(message)}
            <div class="message-time">${getCurrentTime()}</div>
        </div>
    `;
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
    
    state.chatHistory.push({ role: 'user', content: message, time: new Date() });
}

function addAIMessage(message) {
    const container = document.getElementById('chatContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'chat-message message-ai';
    messageDiv.innerHTML = `
        <div class="message-content">
            ${message}
            <div class="message-time">${getCurrentTime()}</div>
        </div>
    `;
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
    
    state.chatHistory.push({ role: 'ai', content: message, time: new Date() });
}

function addAISystemMessage(message) {
    const container = document.getElementById('chatContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'chat-message message-ai';
    messageDiv.innerHTML = `
        <div class="message-content" style="background: #dbeafe; border-color: #3b82f6;">
            <strong>ℹ️ System:</strong> ${message}
            <div class="message-time">${getCurrentTime()}</div>
        </div>
    `;
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
}

function showTypingIndicator() {
    const container = document.getElementById('chatContainer');
    const indicator = document.createElement('div');
    indicator.id = 'typingIndicator';
    indicator.className = 'chat-message message-ai';
    indicator.innerHTML = `
        <div class="message-content">
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        </div>
    `;
    container.appendChild(indicator);
    container.scrollTop = container.scrollHeight;
}

function hideTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// ================================================
// AI Response Generation
// ================================================

function generateAIResponse(userMessage) {
    const msg = userMessage.toLowerCase();
    const location = state.currentLocation;
    const data = state.selectedLocationData;

    // Population queries
    if (msg.includes('population') || msg.includes('people') || msg.includes('live')) {
        if (data) {
            return `According to recent census data, <strong>${location}</strong> has a population of approximately <strong>${data.population.toLocaleString()}</strong> people. Based on news articles from 2025, about 30% of barangays in this area face chronic flooding challenges due to infrastructure limitations.`;
        } else {
            return `Please select a specific location on the map first, and I'll provide you with detailed population data and demographic information.`;
        }
    }

    // Flood risk queries
    if (msg.includes('flood')) {
        if (data) {
            return `<strong>${location}</strong> has a <strong>${data.floodRisk}</strong> flood risk level. ${data.infrastructureStatus}. During monsoon season, this significantly impacts coastal and low-lying barangays. I recommend reviewing the proposed drainage system upgrades estimated at ${data.solutions[0].budget}, which could reduce flood incidents by up to 45% within ${data.solutions[0].timeline}.`;
        } else {
            return `To provide flood risk assessment, please select a location on the map or search for a specific area.`;
        }
    }

    // Volcano queries
    if (msg.includes('volcano') || msg.includes('volcanic') || msg.includes('eruption')) {
        if (data) {
            const volcano = philippineVolcanoes.find(v => v.name === data.nearestVolcano);
            return `The nearest active volcano to <strong>${location}</strong> is <strong>${data.nearestVolcano}</strong>, located approximately <strong>${data.volcanoDistance} km</strong> away. ${volcano ? `Last eruption: ${volcano.lastEruption}. Current status: ${volcano.status}.` : ''} PHIVOLCS continuously monitors this volcano with seismic sensors and visual observations. While direct lava flow is unlikely at this distance, ashfall could occur during major eruptions.`;
        } else {
            return `I can provide volcano proximity data for any location in the Philippines. Please select a location on the map first.`;
        }
    }

    // Earthquake queries
    if (msg.includes('earthquake') || msg.includes('seismic') || msg.includes('quake')) {
        if (data && data.recentEarthquakes.length > 0) {
            const eq = data.recentEarthquakes[0];
            return `Recent seismic activity near <strong>${location}</strong>: A magnitude <strong>${eq.magnitude}</strong> earthquake occurred approximately <strong>${eq.distance} km</strong> away at a depth of <strong>${eq.depth} km</strong> on ${eq.date}. The area has a <strong>${data.earthquakeRisk}</strong> earthquake risk level. I recommend ensuring buildings follow earthquake-resistant design standards and conducting regular evacuation drills.`;
        } else {
            return `Select a location on the map to view detailed earthquake history and seismic risk assessment for that area.`;
        }
    }

    // Solution queries
    if (msg.includes('solution') || msg.includes('fix') || msg.includes('solve') || msg.includes('budget')) {
        if (data) {
            const totalBudget = data.solutions.reduce((sum, sol) => {
                const amount = parseInt(sol.budget.replace(/[^0-9]/g, ''));
                return sum + amount;
            }, 0);
            
            return `For <strong>${location}</strong>, I've identified ${data.solutions.length} major infrastructure improvement projects:<br><br>${data.solutions.map((sol, idx) => 
                `<strong>${idx + 1}. ${sol.problem}</strong><br>Solution: ${sol.solution}<br>Budget: ${sol.budget} | Timeline: ${sol.timeline}<br>`
            ).join('<br>')}<br>Total estimated investment: <strong>₱${totalBudget.toLocaleString()} Million</strong>. These projects can be phased over 2-3 years with projected 45% reduction in disaster-related damages.`;
        } else {
            return `I can provide detailed solutions and budget estimates for infrastructure improvements. Please select a location first.`;
        }
    }

    // Evacuation queries
    if (msg.includes('evacuation') || msg.includes('route') || msg.includes('escape') || msg.includes('safety')) {
        if (data) {
            return `For <strong>${location}</strong>, evacuation planning is critical. Current limitations include ${data.problems.find(p => p.includes('evacuation')) || 'limited evacuation infrastructure'}. The proposed solution includes creating new paved evacuation routes to high-ground areas with clear signage, estimated at ${data.solutions.find(s => s.problem.includes('evacuation'))?.budget || '₱95 Million'}. These routes are designed to remain accessible during moderate flooding and connect directly to designated evacuation centers.`;
        } else {
            return `I can help you plan evacuation routes and assess evacuation infrastructure. Please select a location on the map.`;
        }
    }

    // Weather queries
    if (msg.includes('weather') || msg.includes('forecast') || msg.includes('climate') || msg.includes('rain')) {
        return `I can provide weather forecasts and climate data. Would you like to see:<br>
        • Current weather conditions<br>
        • 7-day forecast<br>
        • Storm tracking (typhoon paths)<br>
        • 3D flood simulation for heavy rainfall scenarios<br>
        • Historical climate patterns<br><br>
        Click the <strong>Weather</strong> button in the header for detailed meteorological data.`;
    }

    // 3D visualization queries
    if (msg.includes('3d') || msg.includes('model') || msg.includes('visualization')) {
        return `GeoVision uses advanced 3D visualization technology. I can show you:<br>
        • 3D building models based on OSM data<br>
        • Terrain elevation and slope analysis<br>
        • Flood flow simulations<br>
        • Architectural mockups of proposed solutions<br>
        • Infrastructure improvement designs<br><br>
        Use the <strong>3D View Toggle</strong> button or click <strong>View 3D Model</strong> on any solution in the data panel.`;
    }

    // Infrastructure queries
    if (msg.includes('infrastructure') || msg.includes('drainage') || msg.includes('road') || msg.includes('bridge')) {
        if (data) {
            return `Infrastructure assessment for <strong>${location}</strong>:<br>
            Current status: ${data.infrastructureStatus}<br>
            Main issues: ${data.problems.join('; ')}<br><br>
            AI-enhanced satellite analysis has identified unmarked drainage channels and informal road networks. The comprehensive infrastructure upgrade plan addresses drainage capacity, slope stability, and connectivity, with solutions ranging from ${data.solutions[0].budget} to ${data.solutions[data.solutions.length-1].budget}.`;
        } else {
            return `I can provide detailed infrastructure assessments including roads, bridges, drainage systems, and power grids. Select a location to begin.`;
        }
    }

    // Help/general queries
    if (msg.includes('help') || msg.includes('what can you') || msg.includes('how do')) {
        return `<strong>Welcome! I'm AI VISION, your intelligent assistant.</strong><br><br>
        I can help you with:<br>
        📊 Population and demographic data<br>
        🌊 Flood risk assessments<br>
        🌋 Volcano proximity and activity (PHIVOLCS data)<br>
        🌍 Earthquake history and seismic risks<br>
        💡 Infrastructure solutions and budget planning<br>
        🚨 Evacuation route planning<br>
        🌤️ Weather forecasts and storm tracking<br>
        🏗️ 3D architectural visualizations<br>
        📸 Image-based location identification<br><br>
        Try asking: "What are the flood risks in Camarines Norte?" or click a location on the map!`;
    }

    // Default response
    return `I understand you're asking about "${userMessage}". ${state.currentLocation ? `For <strong>${state.currentLocation}</strong>, I have comprehensive data available.` : 'Please select a location on the map or search for a specific area first.'} You can ask me about:<br>
    • Hazard risks (floods, earthquakes, volcanoes)<br>
    • Population and demographics<br>
    • Infrastructure status and solutions<br>
    • Evacuation planning<br>
    • Weather and climate data<br>
    • Budget and feasibility analysis<br><br>
    How can I help you specifically?`;
}

// ================================================
// Image Upload and Analysis
// ================================================

function uploadImageToAI() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        showLoading();
        
        // Simulate image processing
        setTimeout(() => {
            hideLoading();
            
            // Add user message
            addUserMessage(`📷 Uploaded image: ${file.name}`);
            
            // Simulate AI analysis
            showTypingIndicator();
            setTimeout(() => {
                hideTypingIndicator();
                addAIMessage(`I've analyzed your image using geolocation and visual recognition AI. This appears to be infrastructure in ${state.currentLocation || 'the Philippines'}. Based on the visual patterns, I can identify:<br><br>
                • Structure type and condition<br>
                • Potential hazards or damage<br>
                • Geographic location (if geotagged)<br>
                • Recommended interventions<br><br>
                Would you like me to generate a 3D rendering of this area or provide a detailed infrastructure assessment?`);
            }, 2000);
        }, 1500);
    };
    
    input.click();
}

// ================================================
// Weather Panel
// ================================================

function showWeatherPanel() {
    const modal = document.getElementById('weatherModal');
    const content = document.getElementById('weatherContent');
    
    modal.classList.remove('hidden');
    
    // Simulate weather data loading
    content.innerHTML = '<div class="weather-loading">Loading weather data...</div>';
    
    setTimeout(() => {
        content.innerHTML = `
            <div class="data-section">
                <h3>Current Weather - ${state.currentLocation || 'Philippines'}</h3>
                <div class="metrics-grid">
                    <div class="metric-card">
                        <div class="metric-label">Temperature</div>
                        <div class="metric-value">28°C</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-label">Conditions</div>
                        <div class="metric-value" style="font-size: 1.2rem;">⛅ Partly Cloudy</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-label">Humidity</div>
                        <div class="metric-value">75%</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-label">Wind Speed</div>
                        <div class="metric-value">15 km/h</div>
                    </div>
                </div>

                <h3 style="margin-top: 2rem;">7-Day Forecast</h3>
                <p style="color: var(--gray-600); margin-bottom: 1rem;">Weather predictions for the coming week</p>
                
                <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 1rem;">
                    ${[1,2,3,4,5,6,7].map(day => `
                        <div style="text-align: center; padding: 1rem; background: var(--gray-50); border-radius: 8px;">
                            <div style="font-weight: 600; margin-bottom: 0.5rem;">Day ${day}</div>
                            <div style="font-size: 2rem;">🌤️</div>
                            <div style="margin-top: 0.5rem;">28°C</div>
                        </div>
                    `).join('')}
                </div>

                <h3 style="margin-top: 2rem;">Storm Tracking</h3>
                <p style="color: var(--gray-600);">No active tropical cyclones in the area. PAGASA monitoring continues.</p>
            </div>
        `;
    }, 1000);
}

function closeWeatherPanel() {
    document.getElementById('weatherModal').classList.add('hidden');
}

function requestWeather() {
    showWeatherPanel();
}

// ================================================
// 3D Model Viewer
// ================================================

function view3DModel(solutionIndex) {
    const modal = document.getElementById('modelViewer');
    const infoDiv = document.getElementById('modelInfo');
    
    if (!state.selectedLocationData) return;
    
    const solution = state.selectedLocationData.solutions[solutionIndex];
    
    modal.classList.remove('hidden');
    
    infoDiv.innerHTML = `
        <h3>${solution.problem}</h3>
        <p><strong>Solution:</strong> ${solution.solution}</p>
        <p><strong>Budget:</strong> ${solution.budget}</p>
        <p><strong>Timeline:</strong> ${solution.timeline}</p>
        <p><strong>Feasibility:</strong> ${solution.feasibility}</p>
        <p style="margin-top: 1rem; color: var(--gray-600);">
            This 3D architectural mockup shows the proposed solution design tailored to ${state.currentLocation}'s 
            specific terrain, geology, and weather conditions. The model uses AI-generated building dimensions 
            based on OSM data and local construction standards.
        </p>
    `;
    
    // In production, this would render an actual 3D model using Three.js or similar
    document.getElementById('modelCanvas').innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; height: 100%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; font-size: 1.5rem; text-align: center; padding: 2rem;">
            🏗️ 3D Model Rendering<br>
            <span style="font-size: 1rem; margin-top: 1rem; opacity: 0.9;">
                Interactive 3D visualization would be displayed here
            </span>
        </div>
    `;
}

function closeModelViewer() {
    document.getElementById('modelViewer').classList.add('hidden');
}

// ================================================
// Map Dimension Toggle
// ================================================

function toggleMapDimension() {
    state.is3DMode = !state.is3DMode;
    const btn = document.getElementById('dimensionText');
    const overlay = document.getElementById('threeDView');
    
    if (state.is3DMode) {
        btn.textContent = '2D View';
        overlay.classList.remove('hidden');
        showNotification('3D view enabled', 'info');
    } else {
        btn.textContent = '3D View';
        overlay.classList.add('hidden');
        showNotification('2D view enabled', 'info');
    }
}

// ================================================
// Hazard Overlay Toggle
// ================================================

function toggleHazardOverlay() {
    state.hazardsEnabled = !state.hazardsEnabled;
    document.getElementById('enableHazards').checked = state.hazardsEnabled;
    updateHazardDisplay();
}

function updateHazardDisplay() {
    const enabled = document.getElementById('enableHazards').checked;
    state.hazardsEnabled = enabled;
    
    // In production, this would show/hide hazard layers on the map
    showNotification(
        `Hazard overlays ${enabled ? 'enabled' : 'disabled'}`,
        'info'
    );
}

// ================================================
// Layer Toggles
// ================================================

function toggleLayer(layerType) {
    console.log(`Toggling layer: ${layerType}`);
    // In production, this would show/hide specific map layers
}

// ================================================
// Map Controls
// ================================================

function zoomIn() {
    if (state.map) {
        state.map.zoomIn();
    }
}

function zoomOut() {
    if (state.map) {
        state.map.zoomOut();
    }
}

function centerMap() {
    if (state.map) {
        state.map.setView([12.8797, 121.7740], 6);
    }
}

function toggleControlPanel() {
    const panel = document.querySelector('.map-controls-panel');
    panel.classList.toggle('minimized');
}

// ================================================
// 3D View Controls
// ================================================

function rotate3DView(direction) {
    console.log(`Rotating 3D view: ${direction}`);
    // In production, this would rotate the 3D canvas
}

function reset3DView() {
    console.log('Resetting 3D view');
    // In production, this would reset 3D camera position
}

// ================================================
// Geocoding Functions
// ================================================

function geocodeAndDisplay(query) {
    // In production, use a geocoding service like Nominatim
    console.log(`Geocoding: ${query}`);
    
    setTimeout(() => {
        hideLoading();
        addAIMessage(`I couldn't find specific hazard data for "${query}" in my database. However, I can still help you with general information about Philippine locations. Try searching for major cities or provinces, or click directly on the map.`);
    }, 1500);
}

function reverseGeocode(lat, lng) {
    // In production, use a reverse geocoding service
    console.log(`Reverse geocoding: ${lat}, ${lng}`);
    
    showLoading();
    
    setTimeout(() => {
        hideLoading();
        addAIMessage(`Location coordinates: ${lat.toFixed(4)}°, ${lng.toFixed(4)}°. I'm analyzing hazard data for this area. Please note that detailed information is available for major locations. Click on a province or city marker for comprehensive data.`);
    }, 1000);
}

// ================================================
// Volcano Details
// ================================================

function getVolcanoDetails(volcanoName) {
    const volcano = philippineVolcanoes.find(v => v.name === volcanoName);
    if (!volcano) return;
    
    addUserMessage(`Tell me about ${volcanoName}`);
    
    showTypingIndicator();
    setTimeout(() => {
        hideTypingIndicator();
        addAIMessage(`<strong>${volcano.name}</strong> is an active volcano in the Philippines monitored by PHIVOLCS.<br><br>
        <strong>Status:</strong> ${volcano.status}<br>
        <strong>Last Eruption:</strong> ${volcano.lastEruption}<br>
        <strong>Coordinates:</strong> ${volcano.lat}°N, ${volcano.lng}°E<br><br>
        This volcano is continuously monitored through seismic sensors, gas emissions analysis, and visual observation. Communities within the 6-8km danger zone have established evacuation protocols and regularly conduct disaster drills. Would you like to see the hazard maps for areas near this volcano?`);
    }, 1500);
}

// ================================================
// Alert System
// ================================================

function showAlert(title, message, type = 'info') {
    const alertSystem = document.getElementById('alertSystem');
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = `
        <button class="alert-close" onclick="this.parentElement.remove()">✕</button>
        <div class="alert-header">
            <span class="alert-icon">${getAlertIcon(type)}</span>
            <strong>${title}</strong>
        </div>
        <div class="alert-body">
            <p>${message}</p>
        </div>
    `;
    
    alertSystem.appendChild(alertDiv);
    
    // Auto-remove after 10 seconds
    setTimeout(() => {
        if (alertDiv.parentElement) {
            alertDiv.style.animation = 'slideOutRight 0.4s ease';
            setTimeout(() => alertDiv.remove(), 400);
        }
    }, 10000);
}

function getAlertIcon(type) {
    const icons = {
        danger: '🚨',
        warning: '⚠️',
        info: 'ℹ️',
        success: '✅'
    };
    return icons[type] || icons.info;
}

function showNotification(message, type) {
    // Simple notification (can be expanded)
    console.log(`[${type.toUpperCase()}] ${message}`);
}

// ================================================
// Panel Management
// ================================================

function closeDataPanel() {
    const panel = document.getElementById('dataPanel');
    panel.style.display = 'none';
    state.currentLocation = null;
    state.selectedLocationData = null;
}

function openAISettings() {
    showAlert(
        'AI Settings',
        'AI VISION settings: Language models, data sources, and response preferences can be configured here. (Feature coming soon)',
        'info'
    );
}

// ================================================
// Utility Functions
// ================================================

function showLoading() {
    document.getElementById('loadingOverlay').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.add('hidden');
}

function resetToHome() {
    if (state.map) {
        state.map.setView([12.8797, 121.7740], 6);
    }
    state.currentLocation = null;
    state.selectedLocationData = null;
    showNotification('Map reset to default view', 'info');
}

function shareLocation() {
    if (state.currentLocation) {
        showAlert(
            'Location Shared',
            `Sharing data for ${state.currentLocation} with AI VISION for enhanced analysis.`,
            'success'
        );
    } else {
        showAlert(
            'No Location Selected',
            'Please select a location on the map first.',
            'warning'
        );
    }
}

function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ================================================
// Console Branding
// ================================================

console.log('%c🌍 GEOVISION ', 'background: #1e3a8a; color: white; font-size: 24px; padding: 10px; font-weight: bold;');
console.log('%cInfrastructure & Disaster Planning Platform', 'color: #3b82f6; font-size: 14px;');
console.log('%cAI VISION Ready • Type state to view current application state', 'color: #7c3aed; font-style: italic;');
