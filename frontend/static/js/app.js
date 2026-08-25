// CYBERCRIME COMMAND CENTER - Frontend Logic

// State management
let selectedComplaintId = null;
let currentMuleAccountNumber = null;
let currentAlertId = null;
let complaintsList = [];
let atmsList = [];
let policeUnits = [];
let map = null;
let network = null;
let mapMarkers = {};
let policeMarkers = {};
let activeRouteLine = null;
let activePoliceRouteLine = null;
let activeHotspotCircle = null;
let activeCorridorLine = null;
let baseHotspotCircles = [];
let heatLayer = null;

// Layer Groups
let atmLayerGroup = null;
let heatmapLayerGroup = null;
let policeLayerGroup = null;

// Chart Instances
let categoriesChart = null;
let alertsChart = null;
let regionsChart = null;

// Voice Assistant state
let voiceRecognition = null;
let isVoiceListening = false;

// CCTV Animation frame tracker
let cctvAnimationFrame = null;

// Telegram Simulator state
let activeTgChannel = "officer";
const tgChatHistory = {
    officer: [
        { sender: "Officer Bot", text: "🛡️ **NCRP Warning Terminal Activated.**\nWelcome Officer. Available triggers:\n- Type `/hotspots` to fetch risk coordinates.\n- Type `/status [NCRP-ID]` to inspect fraud files.\n- Type `/dispatch [NCRP-ID]` to deploy patrols.", timestamp: new Date(), isBot: true }
    ],
    citizen: [
        { sender: "Citizen Help Bot", text: "🙏 **Welcome to Digital Safety Support.**\nI can help you report cyber frauds and check safety alerts. Type `/report [What happened]` to log an incident immediately.", timestamp: new Date(), isBot: true }
    ],
    bank: [
        { sender: "Bank Nodal Bot", text: "🏦 **CFCFRMS Nodal Bank Console.**\nAuthorized desk listening. Type `/freeze [Account-Number]` to lock down suspect nodes.", timestamp: new Date(), isBot: true }
    ]
};

// Coordinate Centroids of Indian States for Geospatial Laundering Corridors
const STATE_COORDINATES = {
    "Delhi": [28.6139, 77.2090],
    "Haryana": [29.0588, 76.0856],
    "Jharkhand": [23.6102, 85.2799],
    "West Bengal": [22.9868, 87.8550],
    "Karnataka": [15.3173, 75.7139],
    "Maharashtra": [19.7515, 75.7139],
    "Uttar Pradesh": [26.8467, 80.9462],
    "Bihar": [25.0961, 85.3131],
    "Rajasthan": [27.0238, 74.2179],
    "Madhya Pradesh": [22.9734, 78.6569],
    "Gujarat": [22.2587, 71.1924],
    "Andhra Pradesh": [15.9129, 79.7400],
    "Odisha": [20.9517, 85.0985],
    "Chhattisgarh": [21.2787, 81.8661]
};

// DOM Elements
const statsTotal = document.getElementById("stat-total-complaints");
const statsBlocked = document.getElementById("stat-blocked-funds");
const statsAlerts = document.getElementById("stat-active-alerts");
const statsPrevention = document.getElementById("stat-prevention-rate");
const listContainer = document.getElementById("complaints-list");
const searchInput = document.getElementById("search-complaint");

const briefEmpty = document.getElementById("brief-empty");
const briefDetails = document.getElementById("brief-details");
const briefId = document.getElementById("brief-id");
const briefCategory = document.getElementById("brief-category");
const briefAmount = document.getElementById("brief-amount");
const briefMule = document.getElementById("brief-mule");
const briefTime = document.getElementById("brief-time");
const briefStatus = document.getElementById("brief-status");
const briefNarrative = document.getElementById("brief-narrative");
const briefCorridor = document.getElementById("brief-corridor");

// Syndicate and Explainability XAI card
const predictivePanel = document.getElementById("predictive-panel");
const predConfidenceText = document.getElementById("pred-confidence-text");
const predConfidenceBar = document.getElementById("pred-confidence-bar");
const predLocationName = document.getElementById("pred-location-name");
const predTimeWindow = document.getElementById("pred-time-window");
const syndicateName = document.getElementById("syndicate-name");
const syndicateMO = document.getElementById("syndicate-mo");

const xaiProximityPct = document.getElementById("xai-proximity-pct");
const xaiProximityBar = document.getElementById("xai-proximity-bar");
const xaiCentralityPct = document.getElementById("xai-centrality-pct");
const xaiCentralityBar = document.getElementById("xai-centrality-bar");
const xaiAffinityPct = document.getElementById("xai-affinity-pct");
const xaiAffinityBar = document.getElementById("xai-affinity-bar");
const xaiReasoning = document.getElementById("xai-reasoning");

const actionPanel = document.getElementById("action-panel");
const btnFreezeMule = document.getElementById("btn-freeze-mule");
const btnDispatchLea = document.getElementById("btn-dispatch-lea");
const btnCctv = document.getElementById("btn-cctv");
const logsConsole = document.getElementById("logs-console");

const toggleSimBtn = document.getElementById("toggle-sim-btn");
const manualSimBtn = document.getElementById("manual-sim-btn");
const statusText = document.getElementById("simulation-status-text");

const tabMap = document.getElementById("tab-map");
const tabNetwork = document.getElementById("tab-network");
const tabTelegram = document.getElementById("tab-telegram");
const tabWebhooks = document.getElementById("tab-webhooks");
const mapContainer = document.getElementById("map-container");
const networkContainer = document.getElementById("network-container");
const telegramContainer = document.getElementById("telegram-container");
const webhooksContainer = document.getElementById("webhooks-container");

// Voice Assistant
const voiceAssistantBtn = document.getElementById("voice-assistant-btn");
const voiceMicIcon = document.getElementById("voice-mic-icon");
const voiceStatusText = document.getElementById("voice-status-text");

// Telegram DOM elements
const tgChatHeader = document.getElementById("tg-chat-header");
const tgChatMessages = document.getElementById("tg-chat-messages");
const tgChatInput = document.getElementById("tg-chat-input");
const tgSendBtn = document.getElementById("tg-send-btn");

// CCTV Modal Elements
const cctvModal = document.getElementById("cctv-modal");
const closeCctvBtn = document.getElementById("close-cctv-btn");
const cctvAtmId = document.getElementById("cctv-atm-id");
const cctvThreatStatus = document.getElementById("cctv-threat-status");
const cctvObfuscationPct = document.getElementById("cctv-obfuscation-pct");
const cctvTimestamp = document.getElementById("cctv-timestamp");
const cctvCanvas = document.getElementById("cctv-canvas");

// Evidence Dossier Modal Elements
const evidenceModal = document.getElementById("evidence-modal");
const closeEvidenceBtn = document.getElementById("close-evidence-btn");
const btnShowEvidence = document.getElementById("btn-show-evidence");
const btnPrintEvidence = document.getElementById("btn-print-evidence");
const evidenceContent = document.getElementById("evidence-content");

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    initMap();
    initCharts();
    initVoiceAssistant();
    setupEventListeners();
    
    // Core polling loops
    fetchStats();
    fetchATMs();
    fetchPoliceUnits();
    fetchComplaints().then(() => {
        if (complaintsList.length > 0) {
            selectComplaint(complaintsList[0].id);
        }
    });
    fetchDBSCANHotspots();
    renderTelegramChat();
    fetchWebhooks();
    fetchSyndicates();
    
    // Poll stats, complaints and dynamic structures every 5 seconds
    setInterval(fetchStats, 5000);
    setInterval(fetchComplaints, 5000);
    setInterval(fetchPoliceUnits, 5000);
    setInterval(fetchSyndicates, 10000);
});

// 1. Initialize Leaflet Map
function initMap() {
    map = L.map('map').setView([20.5937, 78.9629], 5);
    
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    atmLayerGroup = L.layerGroup().addTo(map);
    heatmapLayerGroup = L.layerGroup().addTo(map);
    policeLayerGroup = L.layerGroup().addTo(map);
}

// 2. Initialize Chart.js Widgets
function initCharts() {
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { color: 'rgba(0, 0, 0, 0.05)' }, ticks: { color: '#475569', font: { size: 9, family: 'monospace' } } },
            y: { grid: { color: 'rgba(0, 0, 0, 0.05)' }, ticks: { color: '#475569', font: { size: 9, family: 'monospace' } } }
        }
    };

    // Category Doughnut Chart
    const ctxCat = document.getElementById('chart-categories').getContext('2d');
    categoriesChart = new Chart(ctxCat, {
        type: 'doughnut',
        data: {
            labels: ["Phishing", "Sextortion", "Job Scam", "Investment", "Lottery"],
            datasets: [{
                data: [0, 0, 0, 0, 0],
                backgroundColor: ['#6366f1', '#ec4899', '#f59e0b', '#ef4444', '#10b981'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#475569', boxWidth: 10, font: { size: 8, family: 'monospace' } }
                }
            }
        }
    });

    // Alert Line Chart
    const ctxAlerts = document.getElementById('chart-alerts').getContext('2d');
    alertsChart = new Chart(ctxAlerts, {
        type: 'line',
        data: {
            labels: ['18:00', '18:01', '18:02', '18:03', '18:04', '18:05'],
            datasets: [{
                label: 'Warnings',
                data: [2, 5, 3, 7, 6, 9],
                borderColor: '#fbbf24',
                backgroundColor: 'rgba(251, 191, 36, 0.05)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: chartOptions
    });

    // Regional Success Bar Chart
    const ctxRegions = document.getElementById('chart-regions').getContext('2d');
    regionsChart = new Chart(ctxRegions, {
        type: 'bar',
        data: {
            labels: ['Delhi', 'Mewat', 'Jamtara', 'BLR', 'MUM'],
            datasets: [{
                data: [0, 0, 0, 0, 0],
                backgroundColor: '#6366f1',
                borderRadius: 4
            }]
        },
        options: chartOptions
    });
}

// 3. Fetch Dashboard Statistics
async function fetchStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();
        
        statsTotal.innerText = data.total_complaints;
        statsBlocked.innerText = `₹${data.blocked_funds_inr.toLocaleString('en-IN')}`;
        statsAlerts.innerText = data.active_alerts;
        statsPrevention.innerText = `${data.prevention_rate_pct}%`;
        
        // Push simulated line data
        const labels = alertsChart.data.labels;
        labels.shift();
        const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        labels.push(timeNow);
        
        const chartData = alertsChart.data.datasets[0].data;
        chartData.shift();
        chartData.push(data.active_alerts + Math.floor(Math.random() * 2));
        alertsChart.update();
    } catch (err) {
        console.error("Error fetching stats:", err);
    }
}

// 4. Fetch ATMs list and plot on GIS Map
async function fetchATMs() {
    try {
        const response = await fetch('/api/atms');
        const data = await response.json();
        atmsList = data;
        renderATMMarkers();
    } catch (err) {
        console.error("Error fetching ATMs:", err);
    }
}

function renderATMMarkers() {
    atmLayerGroup.clearLayers();
    const riskFilter = document.getElementById("select-risk-range") ? document.getElementById("select-risk-range").value : "med_high";
    
    atmsList.forEach(atm => {
        if (riskFilter === "high" && atm.risk_score < 0.7) return;
        if (riskFilter === "med_high" && atm.risk_score < 0.4) return;
        
        let markerColor = "#64748b";
        let fillOpacity = 0.5;
        if (atm.risk_score > 0.7) {
            markerColor = "#ef4444";
            fillOpacity = 0.8;
        } else if (atm.risk_score > 0.4) {
            markerColor = "#f59e0b";
            fillOpacity = 0.7;
        }
        
        if (atm.status === "Under_Surveillance") {
            markerColor = "#3b82f6";
            fillOpacity = 0.9;
        }
        
        const marker = L.circleMarker([atm.lat, atm.lng], {
            radius: 6,
            fillColor: markerColor,
            color: "#0f172a",
            weight: 1.5,
            opacity: 1,
            fillOpacity: fillOpacity
        });
        
        marker.bindPopup(`
            <div class="text-xs font-sans text-slate-900">
                <strong class="block text-slate-800">${atm.bank_name} ATM</strong>
                <span class="block text-slate-600 font-semibold mt-0.5">${atm.location_name}</span>
                <span class="block mt-1 font-bold text-slate-700">Risk Score: ${Math.round(atm.risk_score * 100)}%</span>
                <span class="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${atm.status === 'Normal' ? 'bg-slate-100 text-slate-600' : 'bg-blue-100 text-blue-700'}">${atm.status}</span>
            </div>
        `);
        
        atmLayerGroup.addLayer(marker);
        mapMarkers[`ATM-${atm.id}`] = marker;
    });
}

// 5. Fetch and plot police units
async function fetchPoliceUnits() {
    try {
        const response = await fetch('/api/police-units');
        const units = await response.json();
        policeUnits = units;
        
        Object.keys(policeMarkers).forEach(key => {
            policeLayerGroup.removeLayer(policeMarkers[key]);
            delete policeMarkers[key];
        });
        
        units.forEach(unit => {
            const isResponding = unit.status === "Responding";
            const carEmoji = isResponding ? "🚨" : "🚔";
            
            const icon = L.divIcon({
                html: `<div class="text-lg relative">
                    ${carEmoji}
                    ${isResponding ? '<span class="absolute -top-1 -right-1 flex h-2 w-2"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span class="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span></span>' : ''}
                </div>`,
                className: 'custom-div-icon',
                iconSize: [24, 24]
            });
            
            const marker = L.marker([unit.lat, unit.lng], { icon: icon });
            marker.bindPopup(`
                <div class="text-xs text-slate-900 font-sans">
                    <strong class="block text-slate-800">${unit.name}</strong>
                    <span class="block text-slate-500 font-bold">Region: ${unit.region}</span>
                    <span class="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${unit.status === 'Idle' ? 'bg-slate-100 text-slate-600' : 'bg-red-100 text-red-700'}">${unit.status}</span>
                </div>
            `);
            
            policeLayerGroup.addLayer(marker);
            policeMarkers[unit.id] = marker;
        });
    } catch (err) {
        console.error("Error fetching police:", err);
    }
}

// 6. Fetch DBSCAN-identified historical hotspots & Draw Heatmap
async function fetchDBSCANHotspots() {
    try {
        const response = await fetch('/api/hotspots');
        const hotspots = await response.json();
        
        heatmapLayerGroup.clearLayers();
        baseHotspotCircles = [];
        
        // Build Leaflet Heatmap Layer points
        let heatPoints = hotspots.map(hs => [hs.lat, hs.lng, hs.count * 15]);
        
        // Incorporate high-risk ATMs for high-fidelity interpolation
        atmsList.forEach(atm => {
            if (atm.risk_score >= 0.5) {
                heatPoints.push([atm.lat, atm.lng, atm.risk_score * 8]);
            }
        });
        
        if (heatLayer) map.removeLayer(heatLayer);
        
        heatLayer = L.heatLayer(heatPoints, {
            radius: 35,
            blur: 20,
            maxZoom: 10,
            gradient: {0.3: 'blue', 0.5: 'cyan', 0.7: 'lime', 0.85: 'yellow', 1.0: 'red'}
        });
        
        if (document.getElementById("layer-heatmap").checked) {
            heatLayer.addTo(map);
        }
        
        // Also keep light dotted border bounds of the computed DBSCAN clusters
        hotspots.forEach(hs => {
            const circle = L.circle([hs.lat, hs.lng], {
                radius: hs.radius_deg * 111000,
                color: '#f43f5e',
                fillColor: '#f43f5e',
                fillOpacity: 0.05,
                weight: 1,
                dashArray: '4, 4'
            });
            circle.bindPopup(`
                <div class="text-xs text-slate-900 font-sans">
                    <strong class="text-slate-800 block uppercase tracking-wider text-[10px]">Computed Hotspot Hub</strong>
                    <span class="text-slate-600 block mt-0.5 font-bold">ATM Cash-outs: ${hs.count}</span>
                </div>
            `);
            heatmapLayerGroup.addLayer(circle);
            baseHotspotCircles.push(circle);
        });
        
    } catch (err) {
        console.error("Error fetching hotspots:", err);
    }
}

// 7. Fetch live complaints list & Update Charts
async function fetchComplaints() {
    try {
        const response = await fetch('/api/complaints');
        const data = await response.json();
        complaintsList = data;
        
        renderComplaintsList();
        updateChartsData();
    } catch (err) {
        console.error("Error fetching complaints:", err);
    }
}

function updateChartsData() {
    const catCounts = { "Phishing / Vishing": 0, "Sextortion": 0, "Part-Time Job Scam": 0, "Crypto Investment Fraud": 0, "Lottery Scam": 0 };
    complaintsList.forEach(c => {
        if (catCounts[c.category] !== undefined) catCounts[c.category]++;
    });
    categoriesChart.data.datasets[0].data = Object.values(catCounts);
    categoriesChart.update();
    
    const regTotal = { "Delhi": 0, "Mewat": 0, "Jamtara": 0, "BLR": 0, "MUM": 0 };
    const regBlocked = { "Delhi": 0, "Mewat": 0, "Jamtara": 0, "BLR": 0, "MUM": 0 };
    
    complaintsList.forEach(c => {
        let rKey = "Delhi";
        if (c.victim_location.includes("Mewat") || c.victim_location.includes("Alwar")) rKey = "Mewat";
        else if (c.victim_location.includes("Jamtara") || c.victim_location.includes("Ranchi")) rKey = "Jamtara";
        else if (c.victim_location.includes("Bengaluru")) rKey = "BLR";
        else if (c.victim_location.includes("Mumbai")) rKey = "MUM";
        
        regTotal[rKey] += c.amount;
        if (c.status !== "Pending" && c.status !== "Dispatched") {
            regBlocked[rKey] += c.amount;
        }
    });
    
    const regRates = Object.keys(regTotal).map(k => {
        if (regTotal[k] === 0) return 0;
        return Math.round((regBlocked[k] / regTotal[k]) * 100);
    });
    
    regionsChart.data.datasets[0].data = regRates;
    regionsChart.update();
}

function renderComplaintsList() {
    const filterText = searchInput.value.toLowerCase();
    const confLimit = document.getElementById("slider-conf-thresh") ? parseFloat(document.getElementById("slider-conf-thresh").value) / 100 : 0.40;
    
    const filtered = complaintsList.filter(c => {
        const textMatch = c.complaint_num.toLowerCase().includes(filterText) ||
                          c.category.toLowerCase().includes(filterText) ||
                          c.victim_location.toLowerCase().includes(filterText);
        const confMatch = c.status === "Pending" || (c.prediction_confidence || 0) >= confLimit;
        return textMatch && confMatch;
    });
    
    if (filtered.length === 0) {
        listContainer.innerHTML = `<div class="p-6 text-center text-xs text-slate-500">No matching incidents.</div>`;
        return;
    }
    
    listContainer.innerHTML = filtered.map(c => {
        const dateStr = new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        let statusBadge = '';
        if (c.status === 'Pending') {
            statusBadge = `<span class="bg-rose-50 text-rose-600 border border-rose-200 px-2 py-0.5 rounded text-[10px] font-black">Pending</span>`;
        } else if (c.status === 'L1_Blocked' || c.status === 'L2_Blocked' || c.status === 'Resolved') {
            statusBadge = `<span class="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-black">Secured</span>`;
        } else if (c.status === 'Dispatched') {
            statusBadge = `<span class="bg-indigo-50 text-indigo-600 border border-indigo-200 px-2 py-0.5 rounded text-[10px] font-black">Dispatched</span>`;
        }
        
        const isSelected = selectedComplaintId === c.id ? 'bg-indigo-50/80 border-l-4 border-indigo-650' : 'hover:bg-slate-100/60';
        
        return `
            <div onclick="selectComplaint(${c.id})" class="p-4 cursor-pointer transition-all duration-150 border-b border-slate-150 flex flex-col space-y-2 ${isSelected}">
                <div class="flex items-center justify-between">
                    <span class="font-mono text-xs font-bold text-slate-800">${c.complaint_num}</span>
                    <span class="text-[10px] text-slate-400 font-semibold">${dateStr}</span>
                </div>
                <div class="flex items-center justify-between">
                    <span class="text-xs text-slate-700 font-medium">${c.category}</span>
                    <span class="text-xs font-bold text-rose-600">₹${c.amount.toLocaleString('en-IN')}</span>
                </div>
                <div class="flex items-center justify-between text-[10px] text-slate-500">
                    <span>${c.victim_location}</span>
                    ${statusBadge}
                </div>
            </div>
        `;
    }).join('');
}

// 8. Select a complaint and load detailed prediction corridor, XAI weights
async function selectComplaint(id) {
    selectedComplaintId = id;
    renderComplaintsList();
    
    try {
        const response = await fetch(`/api/complaints/${id}`);
        const c = await response.json();
        
        briefEmpty.classList.add("hidden");
        briefDetails.classList.remove("hidden");
        
        briefId.innerText = c.complaint_num;
        briefCategory.innerText = c.category;
        briefAmount.innerText = `₹${c.amount.toLocaleString('en-IN')}`;
        briefMule.innerText = c.target_account;
        briefTime.innerText = new Date(c.timestamp).toLocaleString();
        briefNarrative.innerText = c.narrative || "No narrative script provided.";
        
        // Status styling
        briefStatus.innerText = c.status.toUpperCase();
        briefStatus.className = "px-2 py-0.5 rounded text-[10px] font-extrabold ";
        if (c.status === 'Pending') {
            briefStatus.classList.add("bg-rose-950", "text-rose-400", "border", "border-rose-900");
        } else if (c.status === 'Dispatched') {
            briefStatus.classList.add("bg-indigo-950", "text-indigo-400", "border", "border-indigo-900");
        } else {
            briefStatus.classList.add("bg-emerald-950", "text-emerald-400", "border", "border-emerald-900");
        }
        
        // Predictive elements
        if (c.predicted_atm_id) {
            predictivePanel.classList.remove("hidden");
            actionPanel.classList.remove("hidden");
            
            const confPct = Math.round(c.prediction_confidence * 100);
            predConfidenceText.innerText = `${confPct}%`;
            predConfidenceBar.style.width = `${confPct}%`;
            
            predConfidenceBar.className = "h-full transition-all duration-500 ";
            if (confPct > 80) predConfidenceBar.classList.add("bg-red-500");
            else if (confPct > 60) predConfidenceBar.classList.add("bg-amber-500");
            else predConfidenceBar.classList.add("bg-blue-500");
            
            predLocationName.innerText = c.predicted_atm_location;
            predTimeWindow.innerText = `Within ${c.prediction_time_window}`;
            
            // Explainable AI (XAI) setup
            if (c.explainability) {
                xaiProximityPct.innerText = `${c.explainability.proximity_importance_pct}%`;
                xaiProximityBar.style.width = `${c.explainability.proximity_importance_pct}%`;
                xaiCentralityPct.innerText = `${c.explainability.network_centrality_importance_pct}%`;
                xaiCentralityBar.style.width = `${c.explainability.network_centrality_importance_pct}%`;
                xaiAffinityPct.innerText = `${c.explainability.category_affinity_pct}%`;
                xaiAffinityBar.style.width = `${c.explainability.category_affinity_pct}%`;
                xaiReasoning.innerText = c.explainability.reasoning;
            }
            
            // Corridor route setup
            if (c.corridor_path) {
                briefCorridor.innerText = c.corridor_path.join(" ➔ ");
            } else {
                briefCorridor.innerText = "Local Routing";
            }
            
            if (c.syndicate) {
                syndicateName.innerText = c.syndicate.name;
                syndicateMO.innerText = c.syndicate.modus_operandi;
            }
            
            if (c.alerts && c.alerts.length > 0) {
                const activeAlert = c.alerts.find(a => a.type === 'LEA_DISPATCH');
                currentAlertId = activeAlert ? activeAlert.id : null;
            } else {
                currentAlertId = null;
            }
            
            plotPredictiveGIS(c);
        } else {
            predictivePanel.classList.add("hidden");
            actionPanel.classList.add("hidden");
            clearPredictiveGIS();
        }
        
        // Only fetch and draw network GNN if the GNN tab is active to ensure visible dimensions
        if (tabNetwork.className.includes("border-indigo-500") || networkContainer.style.opacity === "1") {
            fetchAndDrawNetwork(id);
        }
        
    } catch (err) {
        console.error("Error selecting complaint:", err);
    }
}

// 9. Render Leaflet maps (Flowing Lines & Corridor Polygons)
function plotPredictiveGIS(c) {
    clearPredictiveGIS();
    
    map.setView([c.victim_lat, c.victim_lng], 6);
    
    // 1. Add Victim Marker
    const victimMarker = L.marker([c.victim_lat, c.victim_lng], {
        icon: L.divIcon({
            html: '<div class="w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-950 animate-ping"></div><div class="w-3 h-3 rounded-full bg-emerald-500 border border-slate-950 absolute top-0.5 left-0.5"></div>',
            className: 'custom-div-icon',
            iconSize: [16, 16]
        })
    }).addTo(map);
    victimMarker.bindPopup(`<strong class="text-slate-800">Victim Location</strong>`);
    mapMarkers["victim"] = victimMarker;
    
    // 2. Flowing dash money transfer line
    activeRouteLine = L.polyline([[c.victim_lat, c.victim_lng], [c.atm_lat, c.atm_lng]], {
        color: '#ec4899',
        weight: 3,
        className: 'flow-line-anim',
        opacity: 0.85
    }).addTo(map);
    
    // 3. Predicted warning circle around ATM
    activeHotspotCircle = L.circle([c.atm_lat, c.atm_lng], {
        radius: 6500,
        color: '#ef4444',
        fillColor: '#ef4444',
        fillOpacity: 0.18,
        weight: 1.5
    }).addTo(map);
    activeHotspotCircle.bindPopup(`<strong class="text-slate-800">Target Cash Out Zone</strong>`);
    
    // 4. Draw thick transparent corridor polygon connecting states
    if (c.corridor_path && c.corridor_path.length > 1) {
        const corridorPoints = c.corridor_path.map(state => STATE_COORDINATES[state]).filter(coord => coord !== undefined);
        if (corridorPoints.length > 1) {
            // Draw corridor boundary
            activeCorridorLine = L.polyline(corridorPoints, {
                color: '#312e81',
                weight: 14,
                opacity: 0.45,
                lineCap: 'round',
                lineJoin: 'round'
            }).addTo(map);
        }
    }
    
    // 5. Draw police dispatch lines
    if (c.status === "Dispatched" && c.nearest_police_unit) {
        drawPoliceDispatchRoute(c.nearest_police_unit.lat, c.nearest_police_unit.lng, c.atm_lat, c.atm_lng);
    }
}

function drawPoliceDispatchRoute(uLat, uLng, aLat, aLng) {
    if (activePoliceRouteLine) map.removeLayer(activePoliceRouteLine);
    
    activePoliceRouteLine = L.polyline([[uLat, uLng], [aLat, aLng]], {
        color: '#3b82f6',
        weight: 3.5,
        dashArray: '8, 8',
        opacity: 0.8
    }).addTo(map);
}

function clearPredictiveGIS() {
    if (mapMarkers["victim"]) {
        map.removeLayer(mapMarkers["victim"]);
        delete mapMarkers["victim"];
    }
    if (activeRouteLine) {
        map.removeLayer(activeRouteLine);
        activeRouteLine = null;
    }
    if (activePoliceRouteLine) {
        map.removeLayer(activePoliceRouteLine);
        activePoliceRouteLine = null;
    }
    if (activeHotspotCircle) {
        map.removeLayer(activeHotspotCircle);
        activeHotspotCircle = null;
    }
    if (activeCorridorLine) {
        map.removeLayer(activeCorridorLine);
        activeCorridorLine = null;
    }
}

// 10. Fetch and Draw Vis.js Multi-Hop Network Graph
async function fetchAndDrawNetwork(id) {
    try {
        const response = await fetch(`/api/complaints/${id}/network`);
        const graphData = await response.json();
        
        const container = document.getElementById('network-graph');
        
        if (network) {
            try {
                network.destroy();
            } catch (e) {
                console.error("Error destroying network:", e);
            }
            network = null;
        }
        
        const nodes = new vis.DataSet(graphData.nodes.map(n => {
            let color = "#3b82f6"; // Default L1 Mule: Blue
            let shape = "dot";
            let size = 15;
            
            if (n.group === "victim") {
                color = "#10b981"; // Emerald
                shape = "dot";
                size = 18;
            } else if (n.group === "mule_l2") {
                color = "#6366f1"; // Indigo
                shape = "dot";
                size = 15;
            } else if (n.group === "mule_frozen") {
                color = "#475569"; // Slate/Dark Gray
                shape = "dot";
                size = 15;
            } else if (n.group === "atm") {
                color = "#ef4444"; // Red
                shape = "database";
                size = 20;
            }
            
            return {
                id: n.id,
                label: n.label,
                shape: shape,
                size: size,
                color: {
                    background: color,
                    border: '#0f172a',
                    highlight: { background: color, border: '#ffffff' }
                },
                font: { color: '#0f172a', face: 'monospace', size: 9, vadjust: -30 }, // Label offset
                borderWidth: 2,
                title: n.title
            };
        }));
        
        const edges = new vis.DataSet(graphData.edges.map(e => {
            return {
                from: e.from,
                to: e.to,
                label: e.label,
                font: { color: '#334155', size: 9, face: 'monospace', strokeWidth: 0 },
                color: e.color || { color: '#94a3b8' },
                arrows: e.arrows || 'to',
                smooth: { type: 'cubicBezier', forceDirection: 'none', roundness: 0.3 }
            };
        }));
        
        const data = { nodes, edges };
        const options = {
            physics: {
                enabled: true,
                barnesHut: { gravitationalConstant: -2000, centralGravity: 0.3, springLength: 95, springConstant: 0.04 }
            },
            interaction: { hover: true, navigationButtons: true }
        };
        
        network = new vis.Network(container, data, options);
        setTimeout(() => {
            if (network) {
                network.setSize("100%", "100%");
                network.redraw();
                network.fit();
            }
        }, 150);
        
        network.on("selectNode", function (params) {
            const nodeId = params.nodes[0];
            const nodeData = nodes.get(nodeId);
            if (nodeData && nodeId !== "VICTIM_ACCOUNT" && !nodeId.startsWith("ATM-")) {
                currentMuleAccountNumber = nodeId;
                logMessage(`[INVESTIGATE] Selected suspect account: ${nodeId}. Action enabled.`);
            }
        });
        
    } catch (err) {
        console.error("Error drawing network graph:", err);
    }
}

// 11. Interactive Operations: Freeze, Dispatch
async function freezeMuleAccount() {
    if (!currentMuleAccountNumber) {
        logMessage("[ERROR] No target mule account selected.");
        return;
    }
    
    try {
        logMessage(`[API CALL] Dispatching automated freeze request for account ${currentMuleAccountNumber}...`);
        
        const response = await fetch(`/api/freeze-account?account_number=${currentMuleAccountNumber}`, {
            method: 'POST'
        });
        const res = await response.json();
        
        if (response.ok) {
            logMessage(`[SUCCESS] Account ${currentMuleAccountNumber} frozen. Intercepted: ${briefAmount.innerText}.`);
            fetchStats();
            selectComplaint(selectedComplaintId);
            fetchSyndicates();
            
            // Push message to Nodal Bank chatbot panel
            appendTelegramMessage("bank", `Blocked Account ${currentMuleAccountNumber} securely. Balance held.`, false);
        } else {
            logMessage(`[FAILED] Freeze rejected: ${res.detail}`);
        }
    } catch (err) {
        logMessage(`[CRITICAL] Timeout connecting to Citizen Financial Fraud Portal.`);
    }
}

async function dispatchSpecialTeam() {
    if (!currentAlertId && selectedComplaintId) {
        const response = await fetch(`/api/complaints/${selectedComplaintId}`);
        const c = await response.json();
        const activeAlert = c.alerts.find(a => a.type === 'LEA_DISPATCH');
        if (activeAlert) currentAlertId = activeAlert.id;
    }
    
    if (!currentAlertId) {
        logMessage("[ERROR] Alert dispatch is unavailable for this record.");
        return;
    }
    
    try {
        logMessage(`[DISPATCH] Broadcasting coordinates to nearest PCR unit...`);
        const response = await fetch(`/api/dispatch-lea?alert_id=${currentAlertId}`, {
            method: 'POST'
        });
        const res = await response.json();
        
        if (response.ok) {
            logMessage(`[LEA RESPONDING] SWAT Unit dispatched. Computing intercept route...`);
            
            const compResponse = await fetch(`/api/complaints/${selectedComplaintId}`);
            const c = await compResponse.json();
            
            if (c.nearest_police_unit && c.atm_lat) {
                const marker = policeMarkers[c.nearest_police_unit.id];
                if (marker) {
                    let steps = 40;
                    let step = 0;
                    let startLat = c.nearest_police_unit.lat;
                    let startLng = c.nearest_police_unit.lng;
                    let endLat = c.atm_lat;
                    let endLng = c.atm_lng;
                    
                    const sirenIcon = L.divIcon({
                        html: `<div class="text-xl animate-bounce">🚨</div>`,
                        className: 'custom-div-icon',
                        iconSize: [24, 24]
                    });
                    marker.setIcon(sirenIcon);
                    
                    const anim = setInterval(() => {
                        step++;
                        let t = step / steps;
                        let curLat = startLat + (endLat - startLat) * t;
                        let curLng = startLng + (endLng - startLng) * t;
                        
                        marker.setLatLng([curLat, curLng]);
                        drawPoliceDispatchRoute(startLat, startLng, curLat, curLng);
                        
                        if (step >= steps) {
                            clearInterval(anim);
                            logMessage(`[PATROL INTERCEPT] PCR Squad arrived at ATM exit node: ${c.predicted_atm_location}.`);
                            fetchStats();
                            fetchPoliceUnits();
                            selectComplaint(selectedComplaintId);
                        }
                    }, 40);
                } else {
                    fetchStats();
                    fetchPoliceUnits();
                    selectComplaint(selectedComplaintId);
                }
            } else {
                fetchStats();
                fetchPoliceUnits();
                selectComplaint(selectedComplaintId);
            }
            
            // Push message to Officer chatbot panel
            appendTelegramMessage("officer", "PCR Squad dispatched. Map route generated.", false);
        } else {
            logMessage(`[FAILED] Broadcast failed: ${res.detail}`);
        }
    } catch (err) {
        logMessage(`[CRITICAL] Local Police gateway network failure.`);
    }
}

// 12. Voice Assistant Web Speech API integration
function initVoiceAssistant() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        voiceAssistantBtn.style.display = "none";
        return;
    }
    
    voiceRecognition = new SpeechRecognition();
    voiceRecognition.continuous = false;
    voiceRecognition.interimResults = false;
    voiceRecognition.lang = 'en-US';
    
    voiceRecognition.onresult = function(event) {
        const result = event.results[0][0].transcript.toLowerCase().trim();
        logMessage(`[VOICE INPUT] Heard: "${result}"`);
        parseVoiceCommand(result);
    };
    
    voiceRecognition.onend = function() {
        if (isVoiceListening) {
            voiceRecognition.start(); // Auto-restart listening if active
        }
    };
    
    voiceRecognition.onerror = function() {
        isVoiceListening = false;
        updateVoiceButtonUI();
    };
}

function toggleVoiceListening() {
    if (!voiceRecognition) return;
    
    isVoiceListening = !isVoiceListening;
    if (isVoiceListening) {
        voiceRecognition.start();
        logMessage("[VOICE] Hands-free control activated. Listening for commands...");
    } else {
        voiceRecognition.stop();
        logMessage("[VOICE] Hands-free control deactivated.");
    }
    updateVoiceButtonUI();
}

function updateVoiceButtonUI() {
    if (isVoiceListening) {
        voiceMicIcon.className = "fa-solid fa-microphone text-red-500 animate-pulse";
        voiceStatusText.innerText = "Voice Control: Active";
        voiceAssistantBtn.classList.remove("bg-slate-800", "text-slate-300");
        voiceAssistantBtn.classList.add("bg-red-950", "text-red-400", "border-red-800");
    } else {
        voiceMicIcon.className = "fa-solid fa-microphone text-slate-400";
        voiceStatusText.innerText = "Voice Control: Off";
        voiceAssistantBtn.classList.add("bg-slate-800", "text-slate-300");
        voiceAssistantBtn.classList.remove("bg-red-950", "text-red-400", "border-red-800");
    }
}

function speak(text) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Map currentLanguage to speech voice code
        if (currentLanguage === 'hi') utterance.lang = 'hi-IN';
        else if (currentLanguage === 'ta') utterance.lang = 'ta-IN';
        else if (currentLanguage === 'te') utterance.lang = 'te-IN';
        else if (currentLanguage === 'bn') utterance.lang = 'bn-IN';
        else utterance.lang = 'en-US';
        
        utterance.pitch = 1.0;
        utterance.rate = 1.05;
        window.speechSynthesis.speak(utterance);
    }
}

function parseVoiceCommand(cmd) {
    const t = TRANSLATIONS[currentLanguage] || TRANSLATIONS.en;
    
    // Check command intent matching across 5 languages
    const isMap = cmd.includes("map") || cmd.includes("hotspots") || cmd.includes("risk") || cmd.includes("नक्शा") || cmd.includes("मानचित्र") || cmd.includes("வரைபடம்") || cmd.includes("మ్యాప్") || cmd.includes("মানচিত্র");
    const isNetwork = cmd.includes("network") || cmd.includes("mule") || cmd.includes("graph") || cmd.includes("граф") || cmd.includes("म्यूल") || cmd.includes("మ్యూల్") || cmd.includes("মিউল");
    const isTelegram = cmd.includes("chatbot") || cmd.includes("telegram") || cmd.includes("चैटबॉट") || cmd.includes("சாட்பোট") || cmd.includes("చాట్‌బాట్") || cmd.includes("চ্যাটবট");
    const isWebhooks = cmd.includes("syndicate") || cmd.includes("webhook") || cmd.includes("alert") || cmd.includes("वेबहुक") || cmd.includes("வெப்ஹூக்") || cmd.includes("వెబ్‌హుక్") || cmd.includes("ওয়েবহুক");
    
    const isFreeze = cmd.includes("freeze") || cmd.includes("block") || cmd.includes("फ्रीज") || cmd.includes("अवरुद्ध") || cmd.includes("முடக்கு") || cmd.includes("స్తంభన") || cmd.includes("অবরুদ্ধ");
    const isDispatch = cmd.includes("dispatch") || cmd.includes("police") || cmd.includes("squad") || cmd.includes("पुलिस") || cmd.includes("போலீஸ்") || cmd.includes("పోలీసు") || cmd.includes("পুলিশ");
    const isCctv = cmd.includes("camera") || cmd.includes("cctv") || cmd.includes("monitor") || cmd.includes("कैमरा") || cmd.includes("सीसीटीवी") || cmd.includes("கண்கাணிப்பு") || cmd.includes("పర్యవేక్షణ") || cmd.includes("ভিডিও");
    const isSimulate = cmd.includes("simulate") || cmd.includes("new case") || cmd.includes("सिमुलेशन") || cmd.includes("घटना") || cmd.includes("உருவகப்படுத்து") || cmd.includes("అనుకరించు") || cmd.includes("সিমুলেশন");
    const isDossier = cmd.includes("evidence") || cmd.includes("dossier") || cmd.includes("case file") || cmd.includes("সাक्ष्य") || cmd.includes("डोजियर") || cmd.includes("கோப்பு") || cmd.includes("సాక్ష్యాల") || cmd.includes("ডসিয়ার");

    if (isMap) {
        tabMap.click();
        logMessage(`[VOICE CMD] Switched workspace to Map View.`);
        speak(t.voice_nav_map);
    } else if (isNetwork) {
        tabNetwork.click();
        logMessage(`[VOICE CMD] Switched workspace to GNN tree.`);
        speak(t.voice_nav_network);
    } else if (isTelegram) {
        tabTelegram.click();
        logMessage(`[VOICE CMD] Switched workspace to Telegram Hub.`);
        speak(t.voice_nav_telegram);
    } else if (isWebhooks) {
        tabWebhooks.click();
        logMessage(`[VOICE CMD] Switched workspace to Webhooks.`);
        speak(t.voice_nav_webhooks);
    } else if (isFreeze) {
        btnFreezeMule.click();
        speak(t.voice_exec_freeze);
    } else if (isDispatch) {
        btnDispatchLea.click();
        speak(t.voice_exec_dispatch);
    } else if (isCctv) {
        btnCctv.click();
        speak(t.voice_exec_cctv);
    } else if (isSimulate) {
        manualSimBtn.click();
        speak(t.voice_exec_simulate);
    } else if (isDossier) {
        btnShowEvidence.click();
        speak(t.voice_exec_dossier);
    } else {
        logMessage(`[VOICE] Command not matching: "${cmd}"`);
        speak(t.voice_error);
    }
}

// 13. Telegram Simulator Client Interface
function switchTelegramChannel(channel) {
    activeTgChannel = channel;
    
    // Reset borders
    document.getElementById("tg-channel-officer").className = "p-3 cursor-pointer flex items-center space-x-3 hover:bg-slate-800/40";
    document.getElementById("tg-channel-citizen").className = "p-3 cursor-pointer flex items-center space-x-3 hover:bg-slate-800/40";
    document.getElementById("tg-channel-bank").className = "p-3 cursor-pointer flex items-center space-x-3 hover:bg-slate-800/40";
    
    document.getElementById(`tg-channel-${channel}`).className = "p-3 cursor-pointer bg-slate-800/80 border-l-4 border-sky-500 flex items-center space-x-3 hover:bg-slate-800";
    
    // Set Header
    if (channel === "officer") tgChatHeader.innerText = "@CyberLocator_Officer_Bot";
    else if (channel === "citizen") tgChatHeader.innerText = "@CyberLocator_Citizen_Bot";
    else tgChatHeader.innerText = "@CyberLocator_Bank_Bot";
    
    renderTelegramChat();
}

function renderTelegramChat() {
    const list = tgChatHistory[activeTgChannel];
    
    tgChatMessages.innerHTML = list.map(m => {
        const timeStr = new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const bubbleStyle = m.isBot ? "bg-slate-900 text-slate-200 border border-slate-800 self-start" : "bg-sky-600 text-slate-100 self-end";
        
        return `
            <div class="max-w-[75%] p-3 rounded-lg flex flex-col space-y-1.5 shadow-md ${bubbleStyle}">
                <span class="text-[9px] font-black text-slate-400 uppercase tracking-wider">${m.sender}</span>
                <p class="text-xs font-medium leading-relaxed whitespace-pre-line">${m.text}</p>
                <span class="text-[8px] text-slate-500 font-semibold self-end">${timeStr}</span>
            </div>
        `;
    }).join('');
    
    tgChatMessages.scrollTop = tgChatMessages.scrollHeight;
}

function appendTelegramMessage(channel, text, isUser = true) {
    const sender = isUser ? "User / Investigator" : (channel === "officer" ? "Officer Bot" : (channel === "citizen" ? "Citizen Help Bot" : "Bank Nodal Bot"));
    tgChatHistory[channel].push({
        sender: sender,
        text: text,
        timestamp: new Date(),
        isBot: !isUser
    });
    
    if (activeTgChannel === channel) {
        renderTelegramChat();
    }
}

async function sendTelegramMessage() {
    const text = tgChatInput.value.trim();
    if (!text) return;
    
    tgChatInput.value = "";
    
    // 1. Render user bubble
    appendTelegramMessage(activeTgChannel, text, true);
    
    // 2. Call backend chatbot API
    try {
        const response = await fetch('/api/chatbot/query', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bot_type: activeTgChannel, message: text })
        });
        const res = await response.json();
        
        // Render bot typing effect
        setTimeout(() => {
            appendTelegramMessage(activeTgChannel, res.text, false);
        }, 600);
        
    } catch (err) {
        console.error(err);
    }
}

// 14. Procedural Canvas CCTV simulation loop
function openCCTVSimulator() {
    if (!selectedComplaintId) return;
    cctvAtmId.innerText = briefId.innerText;
    cctvModal.classList.remove("hidden");
    
    const ctx = cctvCanvas.getContext('2d');
    cctvCanvas.width = 480;
    cctvCanvas.height = 270;
    
    let frame = 0;
    let suspectX = 80;
    let suspectY = 150;
    let directionX = 0.5;
    
    function drawCCTVFrame() {
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, cctvCanvas.width, cctvCanvas.height);
        
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.08)';
        ctx.lineWidth = 1;
        for (let i = 0; i < cctvCanvas.width; i += 30) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, cctvCanvas.height); ctx.stroke();
        }
        for (let i = 0; i < cctvCanvas.height; i += 30) {
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(cctvCanvas.width, i); ctx.stroke();
        }
        
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2;
        ctx.strokeRect(300, 70, 100, 160);
        ctx.strokeRect(320, 90, 60, 45);
        ctx.beginPath(); ctx.moveTo(310, 160); ctx.lineTo(390, 160); ctx.stroke();
        
        suspectX += directionX;
        if (suspectX > 220 || suspectX < 60) directionX = -directionX;
        
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(suspectX, suspectY - 50, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(suspectX, suspectY - 38); ctx.lineTo(suspectX, suspectY + 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(suspectX - 15, suspectY - 25); ctx.lineTo(suspectX + 15, suspectY - 25); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(suspectX, suspectY + 10); ctx.lineTo(suspectX - 10, suspectY + 45); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(suspectX, suspectY + 10); ctx.lineTo(suspectX + 10, suspectY + 45); ctx.stroke();
        
        const boxX = suspectX - 22;
        const boxY = suspectY - 70;
        const boxW = 44;
        const boxH = 44;
        
        const isBlinked = Math.floor(frame / 15) % 2 === 0;
        
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(boxX, boxY, boxW, boxH);
        
        ctx.fillStyle = '#ef4444';
        ctx.font = '8px monospace';
        ctx.fillText("AI: OBFUSCATION DETECTED", boxX - 10, boxY - 18);
        ctx.fillText(`MASK CONF: ${isBlinked ? '88.4%' : '     '}`, boxX - 10, boxY - 8);
        
        if (Math.random() > 0.96) {
            ctx.fillStyle = 'rgba(34, 197, 94, 0.4)';
            ctx.fillRect(0, Math.random() * cctvCanvas.height, cctvCanvas.width, 2);
        }
        
        if (Math.floor(frame / 30) % 2 === 0) {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(430, 25, 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#22c55e';
        ctx.font = '10px monospace';
        ctx.fillText("REC", 440, 28);
        
        const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
        cctvTimestamp.innerText = dateStr;
        
        frame++;
        cctvAnimationFrame = requestAnimationFrame(drawCCTVFrame);
    }
    
    drawCCTVFrame();
}

function closeCCTVSimulator() {
    cctvModal.classList.add("hidden");
    if (cctvAnimationFrame) {
        cancelAnimationFrame(cctvAnimationFrame);
        cctvAnimationFrame = null;
    }
}

// 15. Dynamic Webhook Alerts CRUD integrations
async function fetchWebhooks() {
    try {
        const response = await fetch('/api/webhooks');
        const data = await response.json();
        const container = document.getElementById("webhooks-list");
        
        if (data.length === 0) {
            container.innerHTML = `<div class="text-[11px] text-slate-500 text-center py-5">No webhooks registered. Enter a REST endpoint URL above.</div>`;
            return;
        }
        
        container.innerHTML = data.map(wh => `
            <div class="py-2.5 flex items-center justify-between text-xs font-mono">
                <div class="flex-1 min-w-0 pr-3">
                    <div class="flex items-center space-x-2">
                        <span class="text-slate-200 font-bold truncate block max-w-[200px]" title="${wh.url}">${wh.url}</span>
                        <span class="px-1.5 py-0.5 rounded text-[8px] bg-slate-800 text-slate-400 border border-slate-700 font-bold">${wh.event_type}</span>
                    </div>
                    <span class="text-[9px] text-slate-500 font-semibold mt-0.5 block">Registered: ${new Date(wh.created_at).toLocaleTimeString()}</span>
                </div>
                <div class="flex space-x-1.5">
                    <button onclick="pingWebhook(${wh.id})" class="px-2 py-1 text-[9px] font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-slate-300">Ping</button>
                    <button onclick="deleteWebhook(${wh.id})" class="px-2 py-1 text-[9px] font-bold bg-rose-950 hover:bg-rose-900 border border-rose-900 rounded text-rose-400"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error("Error fetching webhooks:", err);
    }
}

async function registerWebhook() {
    const urlInput = document.getElementById("webhook-url");
    const evSelect = document.getElementById("webhook-event");
    const url = urlInput.value.trim();
    
    if (!url) {
        logMessage("[ERROR] Webhook API URL endpoint cannot be blank.");
        return;
    }
    
    try {
        logMessage(`[WEBHOOK] Registering external API endpoint: ${url}...`);
        const response = await fetch('/api/webhooks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: url, event_type: evSelect.value })
        });
        const res = await response.json();
        
        if (response.ok) {
            logMessage(`[SUCCESS] Registered webhook: ${url}`);
            urlInput.value = "";
            fetchWebhooks();
        } else {
            logMessage(`[FAILED] Webhook registration failed: ${res.detail}`);
        }
    } catch (err) {
        console.error(err);
    }
}

window.deleteWebhook = async function(id) {
    try {
        logMessage(`[WEBHOOK] Deregistering webhook endpoint...`);
        const response = await fetch(`/api/webhooks/${id}`, { method: 'DELETE' });
        if (response.ok) {
            logMessage(`[SUCCESS] Webhook removed from alert registry.`);
            fetchWebhooks();
        }
    } catch (err) {
        console.error(err);
    }
}

window.pingWebhook = async function(id) {
    try {
        logMessage(`[WEBHOOK] Dispatching dynamic test payload (REST HTTP POST)...`);
        const response = await fetch(`/api/webhooks/test?id=${id}`, { method: 'POST' });
        const res = await response.json();
        logMessage(`[PING RESPONSE] ${res.message}`);
    } catch (err) {
        console.error(err);
    }
}

// 16. Louvain Graph Communities (Syndicates) Loader
async function fetchSyndicates() {
    try {
        const response = await fetch('/api/syndicates');
        const data = await response.json();
        
        const container = document.getElementById("syndicates-list");
        if (Object.keys(data).length === 0) {
            container.innerHTML = `<div class="text-[11px] text-slate-500 text-center py-5">No organized syndicates detected in active ledger loops.</div>`;
            return;
        }
        
        container.innerHTML = Object.keys(data).map(key => {
            const s = data[key];
            const badgeColor = s.risk_status === "High Risk" ? "bg-red-950 text-red-400 border border-red-900" : "bg-amber-950 text-amber-400 border border-amber-900";
            
            return `
                <div class="p-3 bg-slate-950/80 border border-slate-800 rounded flex flex-col space-y-2 hover:border-indigo-500/50 transition-all">
                    <div class="flex items-center justify-between">
                        <span class="font-mono text-xs font-black text-slate-200">${key}</span>
                        <span class="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${badgeColor}">${s.risk_status}</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2 text-[10px] text-slate-400 font-mono">
                        <div><span class="text-slate-600 font-bold">MULE COUNT:</span> <span class="text-slate-300 font-bold">${s.mule_count} accounts</span></div>
                        <div><span class="text-slate-600 font-bold">AVG RISK:</span> <span class="text-slate-300 font-bold">${Math.round(s.avg_risk_score * 100)}%</span></div>
                        <div><span class="text-slate-600 font-bold">PRIMARY BANK:</span> <span class="text-slate-300 font-bold truncate block max-w-[125px]">${s.primary_bank}</span></div>
                        <div><span class="text-slate-600 font-bold">HUB REGION:</span> <span class="text-slate-300 font-bold block truncate max-w-[125px]">${s.operating_region}</span></div>
                    </div>
                    <div class="flex justify-between text-[9px] font-mono border-t border-slate-800/80 pt-1.5 mt-1">
                        <span class="text-slate-500">Secured: ${s.frozen_count}/${s.mule_count} accounts</span>
                        <span class="text-emerald-400 font-bold">Balance: ₹${s.total_balance_inr.toLocaleString('en-IN')}</span>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error("Error loading syndicates:", err);
    }
}

// 17. Case Dossier Markdown to HTML Parser
function convertMarkdownToHtml(md) {
    if (!md) return "";
    let html = md;
    
    // Replace horizontal lines
    html = html.replace(/^---$/gm, '<hr class="border-slate-800 my-4" />');
    
    // Replace headers
    html = html.replace(/^# (.*$)/gim, '<h1 class="text-xl font-black text-slate-100 mt-6 mb-3 uppercase tracking-wider border-b border-indigo-900 pb-1 flex items-center justify-between">$1</h1>');
    html = html.replace(/^## (.*$)/gim, '<h2 class="text-base font-black text-indigo-400 mt-5 mb-2 uppercase tracking-wide border-b border-slate-850 pb-1">$1</h2>');
    html = html.replace(/^### (.*$)/gim, '<h3 class="text-sm font-bold text-slate-200 mt-4 mb-1">$1</h3>');
    
    // Replace blockquotes
    html = html.replace(/^\> (.*$)/gim, '<blockquote class="border-l-4 border-indigo-500 pl-4 py-1 my-3 bg-slate-900/60 rounded italic text-slate-400">$1</blockquote>');
    
    // Replace bold & code tags
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-extrabold text-slate-100">$1</strong>');
    html = html.replace(/`(.*?)`/g, '<code class="bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded font-mono text-pink-500">$1</code>');
    
    // Replace lists
    html = html.replace(/^\* (.*$)/gim, '<li class="list-disc ml-5 my-1 text-slate-300">$1</li>');
    html = html.replace(/^- (.*$)/gim, '<li class="list-disc ml-5 my-1 text-slate-300">$1</li>');
    
    // Parse tables
    let lines = html.split('\n');
    let inTable = false;
    let tableHtml = "";
    
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();
        if (line.startsWith('|') && line.endsWith('|')) {
            if (!inTable) {
                inTable = true;
                tableHtml = '<div class="overflow-x-auto my-4"><table class="w-full text-left border-collapse border border-slate-800 text-[11px] font-mono">';
            }
            let cells = line.split('|').slice(1, -1);
            let isHeaderRow = i + 1 < lines.length && lines[i + 1].trim().startsWith('|---|');
            let isSepRow = line.startsWith('|---|') || line.startsWith('|:---|');
            
            if (isSepRow) continue;
            
            tableHtml += '<tr class="' + (isHeaderRow ? 'bg-slate-900 border-b border-slate-700' : 'border-b border-slate-800 hover:bg-slate-900/30') + '">';
            for (let cell of cells) {
                let cellContent = cell.trim();
                tableHtml += isHeaderRow ? `<th class="p-2.5 font-bold text-slate-200">${cellContent}</th>` : `<td class="p-2.5 text-slate-300">${cellContent}</td>`;
            }
            tableHtml += '</tr>';
        } else {
            if (inTable) {
                inTable = false;
                tableHtml += '</table></div>';
                lines[i - 1] = tableHtml;
            }
        }
    }
    
    html = lines.join('\n');
    return html;
}

async function loadEvidenceDossier() {
    if (!selectedComplaintId) return;
    try {
        logMessage(`[DOSSIER] Generating 65B judicial brief & multi-hop laundering trail...`);
        const response = await fetch(`/api/complaints/${selectedComplaintId}/evidence`);
        const data = await response.json();
        
        evidenceContent.innerHTML = convertMarkdownToHtml(data.evidence_markdown);
        evidenceModal.classList.remove("hidden");
        logMessage(`[SUCCESS] Legal dossier brief loaded successfully.`);
    } catch (err) {
        logMessage(`[ERROR] Connection failure generating judicialbrief.`);
    }
}

function printEvidenceDossier() {
    const w = window.open();
    w.document.write(`
        <html>
        <head>
            <title>I4C Central Command SOC - Case File</title>
            <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css">
            <style>
                body { background: white; color: black; font-family: monospace; font-size: 11px; }
                hr { border-color: #e2e8f0; }
                blockquote { border-left: 4px solid #6366f1; padding-left: 1rem; margin: 1rem 0; font-style: italic; background: #f8fafc; }
                table { width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; font-size: 10px; margin: 1.5rem 0; }
                th, td { padding: 8px; border: 1px solid #cbd5e1; }
                th { background: #f1f5f9; }
                h1 { font-size: 16px; font-weight: bold; border-bottom: 2px solid #312e81; padding-bottom: 4px; margin-top: 1.5rem; text-transform: uppercase; }
                h2 { font-size: 13px; font-weight: bold; color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; margin-top: 1.2rem; text-transform: uppercase; }
                h3 { font-size: 11px; font-weight: bold; margin-top: 1rem; }
            </style>
        </head>
        <body class="p-8">
            <div class="max-w-4xl mx-auto">
                ${evidenceContent.innerHTML}
            </div>
            <script>
                window.onload = function() { window.print(); }
            </script>
        </body>
        </html>
    `);
    w.document.close();
}

function closeEvidenceDossier() {
    evidenceModal.classList.add("hidden");
}

// 18. Manual simulated complaint trigger
async function triggerManualSimulation() {
    logMessage(`[SIMULATE] Spawning manual cybercrime incident...`);
    try {
        const response = await fetch('/api/simulate-complaint', { method: 'POST' });
        const data = await response.json();
        
        const c = data.complaint;
        logMessage(`[NEW COMPLAINT] ID: ${c.complaint_num} | Amount: ₹${c.amount.toLocaleString('en-IN')}`);
        logMessage(`[AI PREDICT] Predicted exit: ${data.prediction.location_name} (Confidence: ${Math.round(data.prediction.confidence*100)}%)`);
        
        // Push alert message to Officer Bot channel history
        appendTelegramMessage("officer", `🚨 **NEW ALERT WARNING:**\nNCRP Complaint ${c.complaint_num} exit predicted at ${data.prediction.location_name}.\n- **Confidence:** ${Math.round(data.prediction.confidence*100)}%\n- **Time Window:** Within ${data.prediction.time_window}\n- **Pattern Discovery:** ${data.prediction.discovered_mo}`, false);
        
        data.dispatched_notifications.forEach(log => {
            logMessage(`[GATEWAY ALERT] ${log.channel} -> ${log.status} [${log.recipient}]`);
        });
        
        await fetchComplaints();
        await fetchStats();
        fetchSyndicates();
        selectComplaint(c.id);
        
    } catch (err) {
        logMessage("[ERROR] Failed to run mock simulator.");
        console.error(err);
    }
}

async function toggleSimulationLoop() {
    try {
        const response = await fetch('/api/simulation/toggle', { method: 'POST' });
        const data = await response.json();
        
        if (data.simulation_active) {
            statusText.innerText = "LIVE_STREAM";
            statusText.className = "text-emerald-400";
            toggleSimBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
            logMessage(`[SYSTEM] Live complaint feed resumed.`);
        } else {
            statusText.innerText = "PAUSED";
            statusText.className = "text-rose-400";
            toggleSimBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            logMessage(`[SYSTEM] Live complaint feed paused.`);
        }
    } catch (err) {
        console.error(err);
    }
}

function logMessage(msg) {
    const div = document.createElement("div");
    div.innerText = `> ${msg}`;
    if (div.innerText.includes("[SUCCESS]") || div.innerText.includes("[LEA RESPONDING]")) {
        div.className = "text-emerald-400 font-bold";
    } else if (div.innerText.includes("[ERROR]") || div.innerText.includes("[FAILED]") || div.innerText.includes("[CRITICAL]")) {
        div.className = "text-rose-400 font-bold";
    } else if (div.innerText.includes("[NEW COMPLAINT]") || div.innerText.includes("[AI PREDICT]")) {
        div.className = "text-slate-200 font-semibold";
    } else if (div.innerText.includes("[GATEWAY ALERT]")) {
        div.className = "text-amber-400";
    } else {
        div.className = "text-slate-400";
    }
    logsConsole.appendChild(div);
    logsConsole.scrollTop = logsConsole.scrollHeight;
}

// 19. Event binding, Layer Toggles and Tabs toggle
function setupEventListeners() {
    searchInput.addEventListener("input", renderComplaintsList);
    btnFreezeMule.addEventListener("click", freezeMuleAccount);
    btnDispatchLea.addEventListener("click", dispatchSpecialTeam);
    btnCctv.addEventListener("click", openCCTVSimulator);
    closeCctvBtn.addEventListener("click", closeCCTVSimulator);
    manualSimBtn.addEventListener("click", triggerManualSimulation);
    toggleSimBtn.addEventListener("click", toggleSimulationLoop);
    voiceAssistantBtn.addEventListener("click", toggleVoiceListening);
    
    // Language selection change event
    const langSelect = document.getElementById("language-select");
    if (langSelect) {
        langSelect.addEventListener("change", e => {
            applyLanguageTranslation(e.target.value);
        });
    }

    // Logout session event
    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            logMessage("[SYSTEM] Terminating investigator session... Redirecting.");
            localStorage.removeItem("soc_auth_token");
            localStorage.removeItem("soc_auth_badge");
            localStorage.removeItem("soc_auth_agency");
            setTimeout(() => {
                window.location.href = "login.html";
            }, 600);
        });
    }
    
    // Webhooks & Evidence binds
    document.getElementById("btn-add-webhook").addEventListener("click", registerWebhook);
    btnShowEvidence.addEventListener("click", loadEvidenceDossier);
    closeEvidenceBtn.addEventListener("click", closeEvidenceDossier);
    btnPrintEvidence.addEventListener("click", printEvidenceDossier);
    
    // Telegram send bindings
    tgSendBtn.addEventListener("click", sendTelegramMessage);
    tgChatInput.addEventListener("keypress", e => {
        if (e.key === "Enter") sendTelegramMessage();
    });
    
    // Layer checkboxes
    document.getElementById("layer-atms").addEventListener("change", e => {
        if (e.target.checked) map.addLayer(atmLayerGroup);
        else map.removeLayer(atmLayerGroup);
    });
    document.getElementById("layer-heatmap").addEventListener("change", e => {
        if (e.target.checked) {
            if (heatLayer) heatLayer.addTo(map);
        } else {
            if (heatLayer) map.removeLayer(heatLayer);
        }
    });
    document.getElementById("layer-police").addEventListener("change", e => {
        if (e.target.checked) map.addLayer(policeLayerGroup);
        else map.removeLayer(policeLayerGroup);
    });

    // Tab switching
    tabMap.addEventListener("click", () => {
        tabMap.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-indigo-500 text-indigo-400 focus:outline-none whitespace-nowrap";
        tabNetwork.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        tabTelegram.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        tabWebhooks.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        
        mapContainer.style.zIndex = 10;
        mapContainer.style.opacity = 1;
        networkContainer.style.zIndex = 0;
        networkContainer.style.opacity = 0;
        networkContainer.style.pointerEvents = "none";
        telegramContainer.style.zIndex = 0;
        telegramContainer.style.opacity = 0;
        telegramContainer.style.pointerEvents = "none";
        webhooksContainer.style.zIndex = 0;
        webhooksContainer.style.opacity = 0;
        webhooksContainer.style.pointerEvents = "none";
    });
    
    tabNetwork.addEventListener("click", () => {
        tabNetwork.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-indigo-500 text-indigo-400 focus:outline-none whitespace-nowrap";
        tabMap.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        tabTelegram.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        tabWebhooks.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        
        networkContainer.style.zIndex = 10;
        networkContainer.style.opacity = 1;
        networkContainer.style.pointerEvents = "auto";
        mapContainer.style.zIndex = 0;
        mapContainer.style.opacity = 0;
        telegramContainer.style.zIndex = 0;
        telegramContainer.style.opacity = 0;
        telegramContainer.style.pointerEvents = "none";
        webhooksContainer.style.zIndex = 0;
        webhooksContainer.style.opacity = 0;
        webhooksContainer.style.pointerEvents = "none";
        
        if (selectedComplaintId) {
            fetchAndDrawNetwork(selectedComplaintId);
        }
    });

    tabTelegram.addEventListener("click", () => {
        tabTelegram.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-indigo-500 text-indigo-400 focus:outline-none whitespace-nowrap";
        tabMap.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        tabNetwork.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        tabWebhooks.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        
        telegramContainer.style.zIndex = 10;
        telegramContainer.style.opacity = 1;
        telegramContainer.style.pointerEvents = "auto";
        mapContainer.style.zIndex = 0;
        mapContainer.style.opacity = 0;
        networkContainer.style.zIndex = 0;
        networkContainer.style.opacity = 0;
        networkContainer.style.pointerEvents = "none";
        webhooksContainer.style.zIndex = 0;
        webhooksContainer.style.opacity = 0;
        webhooksContainer.style.pointerEvents = "none";
    });

    tabWebhooks.addEventListener("click", () => {
        tabWebhooks.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-indigo-500 text-indigo-400 focus:outline-none whitespace-nowrap";
        tabMap.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        tabNetwork.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        tabTelegram.className = "px-5 py-3 text-xs font-black tracking-wider uppercase border-b-2 border-transparent text-slate-400 hover:text-slate-200 focus:outline-none whitespace-nowrap";
        
        webhooksContainer.style.zIndex = 10;
        webhooksContainer.style.opacity = 1;
        webhooksContainer.style.pointerEvents = "auto";
        mapContainer.style.zIndex = 0;
        mapContainer.style.opacity = 0;
        networkContainer.style.zIndex = 0;
        networkContainer.style.opacity = 0;
        networkContainer.style.pointerEvents = "none";
        telegramContainer.style.zIndex = 0;
        telegramContainer.style.opacity = 0;
        telegramContainer.style.pointerEvents = "none";
        
        fetchWebhooks();
        fetchSyndicates();
    });

    // ML parameter controls HUD bindings
    const sliderConf = document.getElementById("slider-conf-thresh");
    const labelConf = document.getElementById("label-conf-thresh");
    const selectRisk = document.getElementById("select-risk-range");

    if (sliderConf && labelConf) {
        sliderConf.addEventListener("input", e => {
            labelConf.innerText = `${e.target.value}%`;
            filterAndRenderDashboard();
        });
    }

    if (selectRisk) {
        selectRisk.addEventListener("change", () => {
            filterAndRenderDashboard();
        });
    }
}

function filterAndRenderDashboard() {
    renderComplaintsList();
    renderATMMarkers();
    fetchDBSCANHotspots();
    
    const confVal = document.getElementById("slider-conf-thresh") ? document.getElementById("slider-conf-thresh").value : 55;
    const riskVal = document.getElementById("select-risk-range") ? document.getElementById("select-risk-range").value : "med_high";
    logMessage(`[HUD CONTROL] ML parameters shifted: Confidence >= ${confVal}%, Risk level: ${riskVal.toUpperCase()}`);
}

// 20. Multi-Language Translations & Dynamic Localization HUD Engine
let currentLanguage = 'en';

const TRANSLATIONS = {
    en: {
        title: "CYBERCRIME COMMAND SOC",
        subtitle: "Fusing Graph Analytics, Spatial-Temporal Corridors, & NLP Pattern Mining",
        stat_triaged: "Total Complaints Triaged",
        stat_frozen: "Intercepted / Frozen (INR)",
        stat_alerts: "Alert Warnings Dispatched",
        stat_ratio: "Fund Blocking Ratio",
        queue_title: "NCRP COMPLAINTS QUEUE",
        search_placeholder: "Search ID, category, city...",
        tab_map: "GIS Interceptor Map",
        tab_network: "GNN Mule Networks",
        tab_telegram: "Telegram Chatbots",
        tab_webhooks: "Syndicates & Webhooks",
        hud_title: "Simulation Control HUD",
        brief_title: "Incident Brief",
        xai_title: "AI Explainability Report",
        actions_title: "Proactive Actions",
        console_title: "Action Log Console",
        btn_freeze: "Freeze Mule Node",
        btn_dispatch: "Dispatch Squad Route",
        btn_cctv: "Monitor ATM CCTV",
        btn_dossier: "Generate Judicial Dossier",
        voice_control_off: "Voice Control: Off",
        voice_control_on: "Voice Control: Active",
        sim_btn: "Simulate Incident",
        atms_label: "ATMs",
        heatmap_label: "Risk Heatmap",
        police_label: "PCR Units",
        voice_nav_map: "Navigating to G I S Interceptor Map view.",
        voice_nav_network: "Navigating to G N N Mule Networks tree.",
        voice_nav_telegram: "Switching to Telegram Nodal Chatbot Hub.",
        voice_nav_webhooks: "Navigating to Syndicates and Webhook integrations H U D.",
        voice_exec_freeze: "Executing automated block command. Securing transacted funds.",
        voice_exec_dispatch: "SWAT Dispatch command initiated. Routing tactical intercept squad.",
        voice_exec_cctv: "Accessing exit A T M secure C C T V stream.",
        voice_exec_simulate: "Injecting fresh cybercrime incident into active queue.",
        voice_exec_dossier: "Generating legal evidence dossier brief.",
        voice_error: "Command not recognized. Please try again."
    },
    hi: {
        title: "साइबर अपराध कमांड SOC",
        subtitle: "ग्राफ एनालिटिक्स, स्थानिक-अस्थायी कॉरिडोर और NLP पैटर्न माइनिंग का एकीकरण",
        stat_triaged: "कुल ट्राइएज्ड शिकायतें",
        stat_frozen: "अवरुद्ध/जब्त धन (INR)",
        stat_alerts: "प्रेषित चेतावनी अलर्ट",
        stat_ratio: "धन अवरोधन अनुपात",
        queue_title: "NCRP शिकायत कतार",
        search_placeholder: "ID, श्रेणी, शहर खोजें...",
        tab_map: "GIS इंटरसेप्टर मानचित्र",
        tab_network: "GNN म्यूल नेटवर्क",
        tab_telegram: "टेलीग्राम चैटबॉट्स",
        tab_webhooks: "सिंडिकेट और वेबहुक",
        hud_title: "सिमुलेशन नियंत्रण HUD",
        brief_title: "घटना विवरण",
        xai_title: "AI व्याख्यात्मक रिपोर्ट",
        actions_title: "सक्रिय कार्रवाइयाँ",
        console_title: "कार्रवाई लॉग कंसोल",
        btn_freeze: "म्यूल खाता फ्रीज करें",
        btn_dispatch: "पुलिस दस्ता प्रेषित करें",
        btn_cctv: "ATM CCTV निगरानी",
        btn_dossier: "न्यायिक फाइल तैयार करें",
        voice_control_off: "आवाज नियंत्रण: बंद",
        voice_control_on: "आवाज नियंत्रण: सक्रिय",
        sim_btn: "घटना का अनुकरण करें",
        atms_label: "ATM",
        heatmap_label: "जोखिम हीटमैप",
        police_label: "PCR पुलिस इकाइयाँ",
        voice_nav_map: "जी आई एस इंटरसेप्टर मानचित्र दृश्य पर जा रहे हैं।",
        voice_nav_network: "जी एन एन म्यूल नेटवर्क ट्री पर जा रहे हैं।",
        voice_nav_telegram: "टेलीग्राम नोडल चैटबॉट हब पर स्विच कर रहे हैं।",
        voice_nav_webhooks: "सिंडिकेट और वेबहुक एकीकरण एच यू डी पर जा रहे हैं।",
        voice_exec_freeze: "स्वचालित अवरोधन आदेश निष्पादित किया जा रहा है। धन सुरक्षित किया जा रहा है।",
        voice_exec_dispatch: "पुलिस दस्ता प्रेषण शुरू। सामरिक बचाव दल का मार्ग निर्धारित किया जा रहा है।",
        voice_exec_cctv: "सुरक्षित सी सी टी वी लाइव स्ट्रीम शुरू की जा रही है।",
        voice_exec_simulate: "सक्रिय कतार में नई साइबर अपराध घटना जोड़ी जा रही है।",
        voice_exec_dossier: "कानूनी साक्ष्य डोजियर सारांश तैयार किया जा रहा है।",
        voice_error: "आदेश समझ नहीं आया। कृपया पुनः प्रयास करें।"
    },
    ta: {
        title: "சைபர் கிரைம் கமாண்ட் SOC",
        subtitle: "வரைபட பகுப்பாய்வு, விண்வெளி-நேர தாழ்வாரங்கள் மற்றும் NLP முறை சுரங்கத்தின் ஒருங்கிணைப்பு",
        stat_triaged: "மொத்த புகார்கள்",
        stat_frozen: "முদக்கப்பட்ட நிதி (INR)",
        stat_alerts: "அனுப்பப்பட்ட எச்சரிக்கைகள்",
        stat_ratio: "நிதி முடக்கும் விகிதம்",
        queue_title: "NCRP புகார்கள் வரிசை",
        search_placeholder: "ID, வகை, நகரம் தேட...",
        tab_map: "GIS வரைபட வழிமறிப்பு",
        tab_network: "GNN மியூல் நெட்வொர்க்",
        tab_telegram: "டெலிகிராம் சாட்பোட்கள்",
        tab_webhooks: "கூட்டணிகள் & வெப்ஹூக்",
        hud_title: "சிமுலேஷன் கட்டுப்பாட்டு HUD",
        brief_title: "சம்பவ சுருக்கம்",
        xai_title: "AI விளக்க அறிக்கை",
        actions_title: "முன்னெச்சரிக்கை நடவடிக்கைகள்",
        console_title: "செயல்பாட்டு பதிவு கன்சோல்",
        btn_freeze: "மியூல் கணக்கை முடக்கு",
        btn_dispatch: "போலீஸ் படையை அனுப்பு",
        btn_cctv: "ATM CCTV கண்காணிப்பு",
        btn_dossier: "நீதித்துறை கோப்பை உருவாக்கு",
        voice_control_off: "குரல் கட்டுப்பாடு: அணைக்கப்பட்டது",
        voice_control_on: "குரல் கட்டுப்பாடு: செயலில் உள்ளது",
        sim_btn: "சம்பவத்தை உருவகப்படுத்து",
        atms_label: "ATMகள்",
        heatmap_label: "ஆபத்து வெப்ப வரைபடம்",
        police_label: "PCR போலீஸ் பிரிவுகள்",
        voice_nav_map: "வரைபட வழிமறிப்பு காட்சிக்கு செல்கிறது.",
        voice_nav_network: "மியூல் நெটவொர்க் காட்சிக்கு செல்கிறது.",
        voice_nav_telegram: "டெலிகிரাম சாட்போட் பகுதிக்கு மாறுகிறது.",
        voice_nav_webhooks: "வெப்ஹூக் பக்கத்திற்கு செல்கிறது.",
        voice_exec_freeze: "மியூல் கணக்கு முடக்கப்படுகிறது.",
        voice_exec_dispatch: "போலீஸ் படை அனுப்பப்படுகிறது.",
        voice_exec_cctv: "சி சி டி வி கண்காணிப்பு திறக்கப்படுகிறது.",
        voice_exec_simulate: "புதிய புகார் உருவாக்கப்படுகிறது.",
        voice_exec_dossier: "நீதித்துறை கோப்பு உருவாக்கப்படுகிறது.",
        voice_error: "கட்டளை புரியவில்லை. மீண்டும் முயலவும்."
    },
    te: {
        title: "సైబర్ క్రైమ్ కమాండ్ SOC",
        subtitle: "గ్రాఫ్ విశ్లేషణ, స్పేషియల్-టెంపోరల్ కారిడార్లు మరియు NLP నమూనా మైనింగ్ ల సమ్మేళనం",
        stat_triaged: "మొత్తం ఫిర్యాదులు",
        stat_frozen: "స్తంభింపజేసిన నిధులు (INR)",
        stat_alerts: "పంపిన హెచ్చరిక అలర్ట్లు",
        stat_ratio: "నిధుల నిలుపుదల నిష్పత్తి",
        queue_title: "NCRP ఫిర్యాదుల క్యూ",
        search_placeholder: "ID, వర్గం, నగరం శోధించండి...",
        tab_map: "GIS ఇంటర్‌సెప్టర్ మ్యాప్",
        tab_network: "GNN మ్యూల్ నెట్‌వర్క్‌లు",
        tab_telegram: "టెలిగ్రామ్ చాట్‌బాట్‌లు",
        tab_webhooks: "సిండికేట్లు & వెబ్‌హుక్‌లు",
        hud_title: "సిమ్యులేషన్ నియంత్రణ HUD",
        brief_title: "ఘటన సారాంశం",
        xai_title: "AI వివరణాত্বక నివేదిక",
        actions_title: "ముందస్తు చర్యలు",
        console_title: "యాక్షన్ లాగ్ కన్సోల్",
        btn_freeze: "మ్యూల్ ఖాతా స్తంభింపజేయి",
        btn_dispatch: "పోలీసు బృందాన్ని పంపించు",
        btn_cctv: "ATM CCTV పర్యవేక్షణ",
        btn_dossier: "న్యాయపరమైన ఫైల్ సృష్టించు",
        voice_control_off: "వాయిస్ కంట్రోల్: ఆఫ్",
        voice_control_on: "వాయిస్ కంట్రోల్: ఆన్",
        sim_btn: "ఘటనను అనుకరించు",
        atms_label: "ATMలు",
        heatmap_label: "రిస్క్ హీట్‌మ్యాప్",
        police_label: "PCR పోలీసు విభాగాలు",
        voice_nav_map: "మ్యాప్ ఇంటర్‌సెప్టర్ వీక్షణకు మారుతున్నాము.",
        voice_nav_network: "మ్యూల్ నెట్‌వర్క్‌ల వీక్షణకు మారుతున్నాము.",
        voice_nav_telegram: "టెలిగ్రామ్ చాట్‌బాట్ హబ్‌కు మారుతున్నాము.",
        voice_nav_webhooks: "వెబ్‌హుక్ మరియు సిండికేట్ల వీక్షణకు మారుతున్నాము.",
        voice_exec_freeze: "ఆటోమేటిక్ నిధుల స్తంభన ఆర్డర్ అమలు చేయబడుతోంది.",
        voice_exec_dispatch: "పోలీసు బృందం ప్రయాణం ప్రారంభమైంది.",
        voice_exec_cctv: "ATM సి సి టి వి పర్యవేక్షణ తెరవబడింది.",
        voice_exec_simulate: "కొత్త సైబర్ క్రైమ్ సంఘటనను అనుకరిస్తున్నాము.",
        voice_exec_dossier: "న్యాయపరమైన సాక్ష్యాల ఫাইల్ సృష్టించబడుతోంది.",
        voice_error: "ఆదేశం అర్థం కాలేదు. దয়చేసి మళ్ళీ ప్రయత్నించండి."
    },
    bn: {
        title: "সাইবার ক্রাইম কমান্ড SOC",
        subtitle: "গ্রাফ অ্যানালিটিক্স, স্পেশিয়াল-টেম্পোরাল করিডোর এবং NLP প্যাটার্ন মাইনিংয়ের সংমিশ্রণ",
        stat_triaged: "মোট অভিযোগ পর্যালোচনা",
        stat_frozen: "আটক / অবরুদ্ধ অর্থ (INR)",
        stat_alerts: "প্রেরিত সতর্কবার্তা",
        stat_ratio: "অর্থ অবরুদ্ধকরণের অনুপাত",
        queue_title: "NCRP অভিযোগের সারি",
        search_placeholder: "ID, বিভাগ বা শহর খুঁজুন...",
        tab_map: "GIS ইন্টারসেপ্টর মানচিত্র",
        tab_network: "GNN মিউল নেটওয়ার্ক",
        tab_telegram: "টেলিগ্রাম চ্যাটবট",
        tab_webhooks: "সিন্ডিকেট এবং ওয়েবহুক",
        hud_title: "সিমুলেশন নিয়ন্ত্রণ HUD",
        brief_title: "ঘটনার বিবরণী",
        xai_title: "AI ব্যাখ্যামূলক রিপোর্ট",
        actions_title: "সক্রিয় পদক্ষেপ সমূহ",
        console_title: "অ্যাকশন লগ কনসোল",
        btn_freeze: "মিউল অ্যাকাউন্ট অবরুদ্ধ করুন",
        btn_dispatch: "পুলিশ টিম পাঠান",
        btn_cctv: "ATM CCTV পর্যবেক্ষণ",
        btn_dossier: "বিচার বিভাগীয় ডসিয়ার তৈরি করুন",
        voice_control_off: "ভয়েস কন্ট্রোল: বন্ধ",
        voice_control_on: "ভয়েস কন্ট্রোল: সক্রিয়",
        sim_btn: "সিমুলেশন শুরু করুন",
        atms_label: "ATM সমূহ",
        heatmap_label: "ঝুঁকি হিটম্যাপ",
        police_label: "PCR পুলিশ ইউনিট",
        voice_nav_map: "জি আই এস ইন্টারসেপ্টর ম্যাপে স্থানান্তরিত হচ্ছে।",
        voice_nav_network: "মিউল নেটওয়ার্ক গ্রাফে স্থানান্তরিত হচ্ছে।",
        voice_nav_telegram: "টেলিগ্রাম চ্যাটবট হাবে স্থানান্তরিত হচ্ছে।",
        voice_nav_webhooks: "সিন্ডিকেট এবং ওয়েবহুক ইন্টিগ্রেশন পেজে স্থানান্তরিত হচ্ছে।",
        voice_exec_freeze: "মিউল অ্যাকাউন্ট ব্লক করার প্রক্রিয়া শুরু হয়েছে।",
        voice_exec_dispatch: "পুলিশ টিম পাঠানোর প্রক্রিয়া শুরু হয়েছে।",
        voice_exec_cctv: "ATM সি সি টি ভি লাইভ ভিডিও দেখা হচ্ছে।",
        voice_exec_simulate: "নতুন সাইবার অপরাধ ঘটনার সিমুলেশন শুরু হচ্ছে।",
        voice_exec_dossier: "বিচার বিভাগীয় ডসিয়ার ফাইল তৈরি হচ্ছে।",
        voice_error: "অনুরোধটি বোঝা যায়নি। আবার চেষ্টা করুন।"
    }
};

function applyLanguageTranslation(lang) {
    currentLanguage = lang;
    const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
    
    // Update simple labels
    document.getElementById("header-title").innerText = t.title;
    document.getElementById("header-subtitle").innerText = t.subtitle;
    document.getElementById("label-stat-triaged").innerText = t.stat_triaged;
    document.getElementById("label-stat-frozen").innerText = t.stat_frozen;
    document.getElementById("label-stat-alerts").innerText = t.stat_alerts;
    document.getElementById("label-stat-ratio").innerText = t.stat_ratio;
    document.getElementById("queue-title-header").innerHTML = `<i class="fa-solid fa-stream mr-2 text-indigo-500"></i>` + t.queue_title;
    document.getElementById("search-complaint").placeholder = t.search_placeholder;
    
    // Update map layer labels
    document.getElementById("label-layer-atms").innerText = t.atms_label;
    document.getElementById("label-layer-heatmap").innerText = t.heatmap_label;
    document.getElementById("label-layer-police").innerText = t.police_label;
    
    // Update tabs (keeping icons)
    document.getElementById("tab-map").innerHTML = `<i class="fa-solid fa-map-location-dot mr-2"></i>` + t.tab_map;
    document.getElementById("tab-network").innerHTML = `<i class="fa-solid fa-diagram-project mr-2"></i>` + t.tab_network;
    document.getElementById("tab-telegram").innerHTML = `<i class="fa-brands fa-telegram mr-2"></i>` + t.tab_telegram;
    document.getElementById("tab-webhooks").innerHTML = `<i class="fa-solid fa-satellite-dish mr-2"></i>` + t.tab_webhooks;
    
    // Update sidebar section headers
    document.getElementById("hud-title-header").innerHTML = `<i class="fa-solid fa-sliders mr-2 text-indigo-400"></i>` + t.hud_title;
    document.getElementById("brief-title-header").innerHTML = `<i class="fa-solid fa-id-card-clip mr-2 text-indigo-400"></i>` + t.brief_title;
    document.getElementById("xai-title-header").innerHTML = `<i class="fa-solid fa-magnifying-glass-chart mr-2 text-rose-500"></i>` + t.xai_title;
    document.getElementById("actions-title-header").innerHTML = `<i class="fa-solid fa-shield-halved mr-2 text-emerald-500"></i>` + t.actions_title;
    document.getElementById("console-title-header").innerHTML = `<i class="fa-solid fa-terminal mr-2 text-slate-400"></i>` + t.console_title;
    
    // Update action button spans
    document.getElementById("span-btn-freeze").innerText = t.btn_freeze;
    document.getElementById("span-btn-dispatch").innerText = t.btn_dispatch;
    document.getElementById("span-btn-cctv").innerText = t.btn_cctv;
    document.getElementById("span-btn-dossier").innerText = t.btn_dossier;
    
    // Update simulate button
    document.getElementById("manual-sim-btn").innerHTML = `<i class="fa-solid fa-bolt mr-1.5"></i>` + t.sim_btn;
    
    // Update voice assistant status text
    const voiceStatusSpan = document.getElementById("voice-status-text");
    if (voiceStatusSpan) {
        voiceStatusSpan.innerText = isVoiceListening ? t.voice_control_on : t.voice_control_off;
    }
    
    // Configure voice recognition language dynamically!
    if (voiceRecognition) {
        if (lang === 'hi') voiceRecognition.lang = 'hi-IN';
        else if (lang === 'ta') voiceRecognition.lang = 'ta-IN';
        else if (lang === 'te') voiceRecognition.lang = 'te-IN';
        else if (lang === 'bn') voiceRecognition.lang = 'bn-IN';
        else voiceRecognition.lang = 'en-US';
        
        logMessage(`[VOICE ASSISTANT] Language set to: ${voiceRecognition.lang}`);
    }
    
    logMessage(`[LOCALIZATION] Dashboard localized to: ${lang.toUpperCase()}`);
}
