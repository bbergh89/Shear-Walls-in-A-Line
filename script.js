// --- Hardcoded Datasets ---

const STUD_AREAS = {
    "2x4": 5.25,
    "2x6": 8.25,
    "2x8": 10.875,
    "2x10": 13.875
};

const STUD_DEPTHS = {
    "2x4": 3.5,
    "2x6": 5.5,
    "2x8": 7.25,
    "2x10": 9.25
};

// Modulus of Elasticity (E), Specific Gravity (G), Compression Perpendicular (Fc_perp), 
// Compression Parallel (Fc), and Column Stability Reference (Emin) from NDS 2018
const LUMBER_SPECIES = {
    "DF#2":  { E: 1600000, G: 0.50, Fc_perp: 625, Fc: 1350, Emin: 580000 },
    "SPF#2": { E: 1400000, G: 0.42, Fc_perp: 425, Fc: 1150, Emin: 510000 }
};

// Nominal shear capacities and apparent shear stiffness
const SHEAR_DATA = {
    "15/32-8d-6": { nominal: 730, Ga: 12000 },
    "15/32-8d-4": { nominal: 1065, Ga: 17000 },
    "15/32-8d-3": { nominal: 1370, Ga: 21000 },
    "15/32-8d-2": { nominal: 1790, Ga: 27000 },
    "15/32-10d-6": { nominal: 915, Ga: 15000 },
    "15/32-10d-4": { nominal: 1350, Ga: 22000 },
    "15/32-10d-3": { nominal: 1745, Ga: 28000 },
    "15/32-10d-2": { nominal: 2280, Ga: 37000 },
    "19/32-8d-6": { nominal: 730, Ga: 12000 },
    "19/32-8d-4": { nominal: 1065, Ga: 17000 },
    "19/32-8d-3": { nominal: 1370, Ga: 21000 },
    "19/32-8d-2": { nominal: 1790, Ga: 27000 },
    "19/32-10d-6": { nominal: 915, Ga: 15000 },
    "19/32-10d-4": { nominal: 1350, Ga: 22000 },
    "19/32-10d-3": { nominal: 1745, Ga: 28000 },
    "19/32-10d-2": { nominal: 2280, Ga: 37000 }
};

// Simpson HDUE allowable tension (lbs), deflection at max tension, dimensions, and minimum wood member thickness (inches)
const HDUE_DATA = {
    "HDUE3":  { tension: 3790,  deflection: 0.127, B: 3.375,  CL: 1.375,  minThickness: 1.5 },
    "HDUE5":  { tension: 5375,  deflection: 0.146, B: 3.375,  CL: 1.375,  minThickness: 3.0 },
    "HDUE7":  { tension: 7015,  deflection: 0.154, B: 3.375,  CL: 1.375,  minThickness: 3.0 },
    "HDUE9":  { tension: 8425,  deflection: 0.159, B: 4.3125, CL: 1.4375, minThickness: 3.5 },
    "HDUE13": { tension: 11900, deflection: 0.164, B: 4.3125, CL: 1.4375, minThickness: 3.5 },
    "HDUE17": { tension: 16040, deflection: 0.094, B: 5.1875, CL: 1.9375, minThickness: 5.5 }
};

// --- DOM Variables ---
const pierCountInput = document.getElementById('pier-count');
const lineLabelInput = document.getElementById('line-label');
const piersContainer = document.getElementById('piers-container');
const calculateBtn = document.getElementById('calculate-btn');
const resultsContainer = document.getElementById('results-container');

// Generate dynamic pier inputs
function renderPierInputs() {
    const count = parseInt(pierCountInput.value) || 1;
    const label = lineLabelInput.value || "A";
    
    // Remember values of existing
    const currentLengths = {};
    document.querySelectorAll('.pier-length').forEach(el => {
        currentLengths[el.dataset.id] = el.value;
    });

    piersContainer.innerHTML = '';

    for(let i=1; i<=count; i++) {
        const defaultName = `${label}-${i}`;
        const existingLength = currentLengths[`pier-${i}`] || '';

        const pierHtml = `
            <div class="pier-row">
                <div class="input-col" style="flex: 0.5">
                    <label>Pier Label</label>
                    <input type="text" class="pier-label" value="${defaultName}">
                </div>
                <div class="input-col" style="flex: 0.4">
                    <label>Length (ft)</label>
                    <input type="number" class="pier-length" data-id="pier-${i}" value="${existingLength}" min="0" step="0.5" placeholder="e.g. 4">
                </div>
                <div class="input-col" style="flex: 0.3; min-width: 80px;">
                    <label>Aspect Ratio</label>
                    <div class="aspect-ratio-display" style="padding-top: 0.75rem; font-weight: 600; color: #8b949e;">--</div>
                </div>
            </div>
        `;
        piersContainer.insertAdjacentHTML('beforeend', pierHtml);
    }
}

// Update Aspect Ratio Displays Dynamically
function updateAspectRatios() {
    const h = parseFloat(document.getElementById('wall-height').value) || 0;
    const lengthInputs = document.querySelectorAll('.pier-length');
    const displayDivs = document.querySelectorAll('.aspect-ratio-display');
    
    lengthInputs.forEach((input, index) => {
        const b = parseFloat(input.value) || 0;
        const displayDiv = displayDivs[index];
        if (!displayDiv) return;
        
        if (h > 0 && b > 0) {
            const ratio = h / b;
            displayDiv.textContent = `${ratio.toFixed(2)}:1`;
            if (ratio > 3.5) {
                displayDiv.style.color = 'var(--highlight-color)'; // Red
            } else if (ratio > 2.0) {
                displayDiv.style.color = '#d29922'; // Warning Orange
            } else {
                displayDiv.style.color = '#56d364'; // Green OK
            }
        } else {
            displayDiv.textContent = '--';
            displayDiv.style.color = '#8b949e';
        }
    });
}

// Optimal Stud Assembly Recommender
function getOptimalStudString(minThick, sizeName) {
    const dStr = sizeName.split('x')[1];
    if (minThick <= 3.0) return `(2) 2x${dStr}`;
    if (minThick === 3.5) return `(1) 4x${dStr}`;
    if (minThick === 4.5) return `(1) 4x${dStr} + (1) 2x${dStr}`;
    if (minThick >= 5.5) return `(1) 6x${dStr} or Solid Post`;
    return `Match ${minThick}" width`;
}

function updateStudRecs() {
    const holdown = document.getElementById('holdown-type').value;
    const minThick = HDUE_DATA[holdown].minThickness;
    const sizeName = document.getElementById('chord-stud-size').value;
    const recStr = getOptimalStudString(minThick, sizeName);
    
    let qtyInput = document.getElementById('chord-stud-qty');
    let currentQty = parseInt(qtyInput.value) || 2;
    const requiredQty = Math.ceil(minThick / 1.5);
    
    if (currentQty < Math.max(2, requiredQty)) {
        qtyInput.value = Math.max(2, requiredQty);
    }
    
    const recText = document.getElementById('stud-rec-text');
    if (recText) {
        recText.textContent = `Optimal: ${recStr} (Min ${minThick}")`;
    }
}

// Event Listeners
pierCountInput.addEventListener('change', () => { renderPierInputs(); updateAspectRatios(); });
lineLabelInput.addEventListener('input', renderPierInputs);
document.getElementById('wall-height').addEventListener('input', updateAspectRatios);
piersContainer.addEventListener('input', (e) => {
    if (e.target.classList.contains('pier-length')) {
        updateAspectRatios();
    }
});
document.getElementById('holdown-type').addEventListener('change', updateStudRecs);
document.getElementById('chord-stud-size').addEventListener('change', updateStudRecs);

// Calculate Logic
calculateBtn.addEventListener('click', () => {
    // 1. Gather all general inputs
    const V_total = parseFloat(document.getElementById('line-force').value);
    const h = parseFloat(document.getElementById('wall-height').value);
    
    const speciesKey = document.getElementById('lumber-species').value;
    const speciesData = LUMBER_SPECIES[speciesKey];
    
    const studQty = parseInt(document.getElementById('chord-stud-qty').value);
    const studSize = document.getElementById('chord-stud-size').value;
    const EndStudArea = studQty * STUD_AREAS[studSize];
    const E = speciesData.E;
    const Fc_perp = speciesData.Fc_perp;

    const holdown = document.getElementById('holdown-type').value;
    const hduCap = HDUE_DATA[holdown].tension;
    const hduDef = HDUE_DATA[holdown].deflection;
    const hduB   = HDUE_DATA[holdown].B;
    const hduCL  = HDUE_DATA[holdown].CL;
    const hduMinThick = HDUE_DATA[holdown].minThickness;

    let user_CL_HDU = parseFloat(document.getElementById('cl-hdu').value);
    const auto_CL_HDU = 1.5 + hduB - hduCL;
    const CL_HDU = isNaN(user_CL_HDU) ? auto_CL_HDU : user_CL_HDU;

    // Stud geometries
    const studSizeStr = document.getElementById('chord-stud-size').value; // e.g. "2x4"
    const studDepth = STUD_DEPTHS[studSizeStr];
    
    // W,comp = 1/2 total length of compression studs bearing area
    // Length of a stud in the short direction is 1.5 in.
    const W_comp = (studQty * 1.5) / 2;

    const sheath = document.getElementById('sheathing-thick').value;
    const nailType = document.getElementById('nail-type').value;
    const nailSpacing = document.getElementById('nail-spacing').value;

    const shearKey = `${sheath}-${nailType}-${nailSpacing}`;
    const panelData = SHEAR_DATA[shearKey];

    if (!panelData) {
        resultsContainer.innerHTML = `<div class="error-msg">Error: Shear data not found for ${shearKey}</div>`;
        return;
    }

    // Determine ASD reduction factor based on load type
    const loadType = document.getElementById('load-type').value;
    const asdReduction = (loadType === 'wind') ? 2.0 : 2.8;

    // Specific Gravity Adjustment Factor for Shear Capacity
    const SG_factor = speciesData.G < 0.5 ? Math.max((1 - (0.5 - speciesData.G)), 0) : 1.0;

    // Nominal -> ASD capacity based on Load Type
    const v_allow = (panelData.nominal * SG_factor) / asdReduction; 
    const Ga = panelData.Ga;

    // 2. Iterate each pier to calculate stiffness
    const piers = [];
    const lengthInputs = document.querySelectorAll('.pier-length');
    const labelInputs = document.querySelectorAll('.pier-label');

    let sum_k = 0;
    let hasError = false;
    
    // Auto-Solver tracking
    let maxTensionRequired = 0;
    let needsSolver = false;
    let needsStudsUpgrade = false;

    for (let i = 0; i < lengthInputs.length; i++) {
        const b = parseFloat(lengthInputs[i].value);
        const name = labelInputs[i].value;

        if (isNaN(b) || b <= 0) {
            resultsContainer.innerHTML = `<div class="error-msg">Error: Invalid length for ${name}</div>`;
            hasError = true;
            break;
        }

        // Aspect Ratio checks and reduction (SDPWS Table 4.3.4)
        const aspect_ratio = h / b;

        if (aspect_ratio > 3.5) {
            resultsContainer.innerHTML = `<div class="error-msg">Error: Pier ${name} has an aspect ratio (h/b = ${aspect_ratio.toFixed(2)}:1) that exceeds the maximum allowable 3.5:1 per SDPWS Table 4.3.4.</div>`;
            hasError = true;
            break;
        }

        // Apply aspect ratio adjustment factor to nominal capacity if h/b > 2.0
        // standard reduction is 1.25 - 0.125(h/b) or more commonly 2b/h for WSP.
        const aspect_factor = (aspect_ratio > 2.0) ? (2.0 * b / h) : 1.0;
        
        // Calculate pier capacity V_allow
        const v_allow_pier = v_allow * aspect_factor;
        const V_allow = v_allow_pier * b;
        
        // Calculate b,eff in feet
        // b,eff equals wall length (b) minus 2*( CL,HDU) minus CL - W,comp (Converting offsets from inches to feet)
        const b_eff = b - (2 * CL_HDU + hduCL + W_comp) / 12;

        if (b_eff <= 0) {
            resultsContainer.innerHTML += `<div class="error-msg">Error: Pier ${name} has effective length <= 0.</div>`;
            hasError = true;
            break;
        }

        // Calculate overturning forces (Tension & Compression) based on V_allow and b_eff
        const Tension = (V_allow * h) / b_eff; 
        // Linear scaling of holdown deflection
        const delta_T = hduDef * (Tension / hduCap);
        
        // Crushing displacement (\Delta_c) interpolated via expected bearing stress vs Fc_perp capacity (at 0.04")
        const bearing_stress = Tension / EndStudArea; 
        const delta_c = 0.04 * (bearing_stress / Fc_perp); 
        
        const delta_a = delta_T + delta_c;

        // 3-term deflection equation
        // term1: Bending (8 * v * h^3) / (E * A * b)
        const term1 = (8 * v_allow_pier * Math.pow(h, 3)) / (E * EndStudArea * b);
        
        // term2: Panel shear (v * h) / (1000 * Ga)
        const term2 = (v_allow_pier * h) / (1000 * Ga);

        // term3: Wall anchorage (h * delta_a) / b
        const term3 = (h * delta_a) / b;

        const delta_allow = term1 + term2 + term3;

        // Stiffness k = V_allow / delta_allow
        const k = V_allow / delta_allow;
        
        sum_k += k;

        piers.push({
            name, b, V_allow, delta_allow, k,
            v_allow_pier, h, E, EndStudArea, Ga, delta_a,
            term1, term2, term3,
            Tension, hduDef, hduCap, delta_T, delta_c, Fc_perp, b_eff,
            hduB, hduCL, CL_HDU, W_comp, isCustomCL_HDU: !isNaN(user_CL_HDU),
            studDepth, Emin: speciesData.Emin, Fc: speciesData.Fc
        });
    }

    if (hasError) {
        document.getElementById('visualization-card').style.display = 'none';
        return;
    }

    // --- Generate Visualization ---
    const swLabel = document.getElementById('sw-label').value || 'SW';
    const visContainer = document.getElementById('visualization-container');
    const visCard = document.getElementById('visualization-card');
    
    let visHtml = '';
    piers.forEach(p => {
        const V_assigned = V_total * (p.k / sum_k);
        visHtml += `
            <div class="visual-pier" style="flex: ${p.b};">
                <div class="visual-stud-boundary left"></div>
                <div class="visual-stud-boundary right"></div>
                
                <span class="pier-length-label">${p.b} ft</span>
                
                <span class="visual-label-sw" style="color: var(--primary-hover); font-size: 1rem; margin-bottom: 2px;">${V_assigned.toFixed(1)} lbs</span>
                <span class="visual-label-sw">${swLabel}</span>
                <span class="visual-label-detail">${sheath}" w/ ${nailType}@${nailSpacing}"</span>
                
                <span class="visual-label-studs left" style="text-align: center;">(${studQty}) ${studSize}<br>${holdown}</span>
                <span class="visual-label-studs right" style="text-align: center;">(${studQty}) ${studSize}<br>${holdown}</span>
            </div>
        `;
    });
    visContainer.innerHTML = visHtml;
    visCard.style.display = 'block';
    // ----------------------------

    // 3. Distribute Force
    let resultsHtml = '';
    let totalAssigned = 0;

    piers.forEach(p => {
        const V_assigned = V_total * (p.k / sum_k);
        totalAssigned += V_assigned;
        
        const actual_deflection = V_assigned / p.k;

        const statusLabel = V_assigned > p.V_allow 
            ? `<span style="color:var(--highlight-color)"> (Overstressed!)</span>` 
            : `<span style="color:#56d364"> (OK)</span>`;

        const mathJaxString = `
            \\[
            \\begin{aligned}
            ${ p.isCustomCL_HDU ? `CL_{\\text{HDU}} &= ${p.CL_HDU.toFixed(3)}\\text{ in. (User Override)} \\\\` : `CL_{\\text{HDU}} &= 1.5 + B_{\\text{HDU}} - CL_{\\text{tab}} = 1.5 + ${p.hduB.toFixed(3)} - ${p.hduCL.toFixed(3)} = ${p.CL_HDU.toFixed(3)}\\text{ in.} \\\\` }
            W_{\\text{comp}} &= {\\text{Width}_{\\text{Studs}}} / 2 = ${p.W_comp.toFixed(2)}\\text{ in.} \\\\
            b_{\\text{eff}} &= b - \\frac{2(CL_{\\text{HDU}}) + CL_{\\text{tab}} + W_{\\text{comp}}}{12} \\\\
            b_{\\text{eff}} &= ${p.b} - \\frac{2(${p.CL_HDU.toFixed(3)}) + ${p.hduCL.toFixed(3)} + ${p.W_comp.toFixed(2)}}{12} = ${p.b_eff.toFixed(3)}\\text{ ft} \\\\[1em]
            T &= C = \\frac{V_{\\text{allow}} \\times h}{b_{\\text{eff}}} = \\frac{${p.V_allow.toFixed(1)} \\times ${p.h}}{${p.b_eff.toFixed(3)}} = ${p.Tension.toFixed(1)} \\text{ lbs} \\\\
            \\Delta_T &= \\Delta_{\\text{HDU}} \\times \\frac{T}{T_{\\text{allow,HDU}}} = ${p.hduDef.toFixed(3)} \\times \\frac{${p.Tension.toFixed(1)}}{${p.hduCap}} = ${p.delta_T.toFixed(4)}\\text{ in.} \\\\
            \\Delta_c &= 0.04 \\times \\frac{C / A_{\\text{bearing}}}{F_{c\\perp}} = 0.04 \\times \\frac{${p.Tension.toFixed(1)} / ${p.EndStudArea.toFixed(2)}}{${p.Fc_perp}} = ${p.delta_c.toFixed(4)}\\text{ in.} \\\\
            \\Delta_a &= \\Delta_T + \\Delta_c = ${p.delta_T.toFixed(4)} + ${p.delta_c.toFixed(4)} = ${p.delta_a.toFixed(4)}\\text{ in.} \\\\[1em]
            \\Delta_{\\text{allow}} &= \\frac{8(${p.v_allow_pier.toFixed(1)})(${p.h}^3)}{(${p.E})(${p.EndStudArea.toFixed(2)})(${p.b})} + \\frac{(${p.v_allow_pier.toFixed(1)})(${p.h})}{1000(${p.Ga})} + \\frac{(${p.h})(${p.delta_a.toFixed(4)})}{${p.b}} \\\\
            \\Delta_{\\text{allow}} &= ${p.term1.toFixed(4)} + ${p.term2.toFixed(4)} + ${p.term3.toFixed(4)} \\\\
            \\Delta_{\\text{allow}} &= ${p.delta_allow.toFixed(4)}\\text{ in.}
            \\end{aligned}
            \\]
        `;

        const T_actual = (V_assigned * p.h) / p.b_eff;
        const T_status = T_actual > p.hduCap 
            ? `<span style="color:var(--highlight-color); font-weight:bold;">FAIL</span>` 
            : `<span style="color:#56d364; font-weight:bold;">OK</span>`;
            
        // Column buckling mechanics NDS 3.7.1
        const le = p.h * 12; // length in inches
        const FcE = (0.822 * p.Emin) / Math.pow(le / p.studDepth, 2);
        const CD = 1.6; // Load duration factor standard for lateral wind/seismic
        const Fc_star = p.Fc * CD;
        const ratio_FcE = FcE / Fc_star;
        const c_buckle = 0.8;
        const term1_Cp = (1 + ratio_FcE) / (2 * c_buckle);
        const term2_Cp = ratio_FcE / c_buckle;
        const Cp = term1_Cp - Math.sqrt(Math.pow(term1_Cp, 2) - term2_Cp);
        const Fc_prime = Fc_star * Cp;
        const C_buckling = Fc_prime * p.EndStudArea;
        const C_crushing = p.Fc_perp * p.EndStudArea;
        
        const isTensionFail = T_actual > p.hduCap;
        const isBucklingFail = T_actual > C_buckling;
        const isCrushingFail = T_actual > C_crushing;
        
        if (T_actual > maxTensionRequired) maxTensionRequired = T_actual;
        if (isTensionFail || isBucklingFail || isCrushingFail) needsSolver = true;
        if (isBucklingFail || isCrushingFail) needsStudsUpgrade = true;

        const C_status_b = isBucklingFail ? `<span style="color:var(--highlight-color); font-weight:bold;">FAIL</span>` : `<span style="color:#56d364; font-weight:bold;">OK</span>`;
        const C_status_c = isCrushingFail ? `<span style="color:var(--highlight-color); font-weight:bold;">FAIL</span>` : `<span style="color:#56d364; font-weight:bold;">OK</span>`;

        const strengthCheckMathJax = `
            \\[
            \\begin{aligned}
            T_{\\text{actual}} &= C_{\\text{actual}} = \\frac{V_{\\text{allocated}} \\times h}{b_{\\text{eff}}} = \\frac{${V_assigned.toFixed(1)} \\times ${p.h}}{${p.b_eff.toFixed(3)}} = ${T_actual.toFixed(1)} \\text{ lbs} \\\\[1em]
            
            &\\text{HDUE Tension Check:} \\\\
            T_{\\text{allow,HDU}} &= ${p.hduCap}\\text{ lbs} \\quad \\rightarrow \\quad \\frac{${T_actual.toFixed(1)}}{${p.hduCap}} = ${(T_actual / p.hduCap).toFixed(2)} \\quad \\text{(${T_actual > p.hduCap ? 'FAIL' : 'OK'})} \\\\[1em]
            
            &\\text{Chord Compression Check (Buckling - In-Plane):} \\\\
            F_{cE} &= \\frac{0.822 E_{\\text{min}}}{(l_e / d)^2} = \\frac{0.822 (${p.Emin})}{(${le} / ${p.studDepth})^2} = ${FcE.toFixed(1)} \\text{ psi} \\\\
            F_c^* &= F_c \\times C_D = ${p.Fc} \\times 1.6 = ${Fc_star.toFixed(1)} \\text{ psi} \\\\
            C_P &= \\frac{1 + (F_{cE} / F_c^*)}{2c} - \\sqrt{\\dots} = ${Cp.toFixed(3)} \\\\
            C_{\\text{buckling}} &= (F_c^* \\times C_P) \\times A = (${Fc_star.toFixed(1)} \\times ${Cp.toFixed(3)}) \\times ${p.EndStudArea.toFixed(2)} = ${C_buckling.toFixed(1)} \\text{ lbs} \\quad \\text{(${T_actual > C_buckling ? 'FAIL' : 'OK'})} \\\\[1em]
            
            &\\text{Chord Compression Check (Crushing - Perpendicular to Grain):} \\\\
            C_{\\text{crushing}} &= F_{c\\perp} \\times A = ${p.Fc_perp} \\times ${p.EndStudArea.toFixed(2)} = ${C_crushing.toFixed(1)} \\text{ lbs} \\quad \\text{(${T_actual > C_crushing ? 'FAIL' : 'OK'})}
            \\end{aligned}
            \\]
        `;

        resultsHtml += `
            <div class="result-row" style="display:flex; flex-direction:column; align-items:flex-start;">
                <div style="width:100%; display:flex; justify-content:space-between; align-items:center;">
                    <span class="result-label">Pier ${p.name} (${p.b} ft):</span>
                    <span>
                        k = ${p.k.toFixed(1)} lbs/in <br/>
                        &Delta;<sub>actual</sub> = ${actual_deflection.toFixed(3)}" (&Delta;<sub>allow</sub> = ${p.delta_allow.toFixed(3)}")<br/>
                        <span class="result-value">V_dist = ${V_assigned.toFixed(1)} lbs</span> 
                        / V_allow = ${p.V_allow.toFixed(1)} lbs ${statusLabel}
                    </span>
                </div>
                <div style="background-color:rgba(0,0,0,0.2); padding:1rem; margin-top:1rem; border-radius:6px; width:100%; box-sizing:border-box; overflow-x:auto;">
                    <div style="display:flex; gap: 2rem; margin-bottom: 1rem;">
                        <span style="font-size:0.9rem; color:#8b949e;">HDUE Tension Check: ${T_status}</span>
                        <span style="font-size:0.9rem; color:#8b949e;">Chord Buckling: ${C_status_b}</span>
                        <span style="font-size:0.9rem; color:#8b949e;">Chord Crushing: ${C_status_c}</span>
                    </div>
                    <hr style="border-color: rgba(255,255,255,0.1); margin-bottom:1rem;"/>
                    <span style="font-size:0.9rem; color:#8b949e;">Strength Checks Breakdown:</span>
                    ${strengthCheckMathJax}
                </div>
                <div style="background-color:rgba(0,0,0,0.2); padding:1rem; margin-top:0.5rem; border-radius:6px; width:100%; box-sizing:border-box; overflow-x:auto;">
                    <span style="font-size:0.9rem; color:#8b949e;">Deflection at Maximum Pier Capacity (3-term calculation):</span>
                    ${mathJaxString}
                </div>
            </div>
        `;
    });

    resultsHtml += `
        <div class="result-summary">
            <div class="result-row total" style="border:none; padding: 0;">
                <span>Total Applied Force:</span>
                <span>${V_total.toFixed(1)} lbs</span>
            </div>
            <div class="result-row total" style="border:none; padding: 0;">
                <span>Total Distributed Force:</span>
                <span>${totalAssigned.toFixed(1)} lbs</span>
            </div>
        </div>
    `;

    if (needsSolver && !hasError) {
        resultsHtml += `
            <div class="card" style="margin-top:2rem; border: 1px dashed var(--highlight-color); text-align:center;">
                <h3 style="color:var(--highlight-color);">Critical Component Limits Exceeded</h3>
                <p>One or more piers exceed the allowable capacities of the currently selected Holdown or Chord Stud boundary configurations.</p>
                <button id="auto-solve-btn" class="calculate-btn" style="background-color: var(--highlight-color); color: white; width: auto; padding: 0.75rem 2rem; margin-top: 1rem;">&rarr; Auto-Size Components & Recalculate</button>
            </div>
        `;
    }

    resultsContainer.innerHTML = resultsHtml;

    // Add Solver listener
    if (needsSolver && !hasError && document.getElementById('auto-solve-btn')) {
        document.getElementById('auto-solve-btn').addEventListener('click', () => {
             // Upgrade Holdown iteratively based on global max tension
             const hdus = ["HDUE3", "HDUE5", "HDUE7", "HDUE9", "HDUE13", "HDUE17"];
             const holdownSelect = document.getElementById('holdown-type');
             let currentIdx = hdus.indexOf(holdownSelect.value);
             
             // Ensure holdown can accommodate the max recorded tension safely
             while (currentIdx < hdus.length - 1 && HDUE_DATA[hdus[currentIdx]].tension < maxTensionRequired) {
                 currentIdx++;
             }
             holdownSelect.value = hdus[currentIdx];
             
             // Upgrade Studs if compression failing
             const studQtyInput = document.getElementById('chord-stud-qty');
             let qty = parseInt(studQtyInput.value);
             if (needsStudsUpgrade && qty < 6) {
                 studQtyInput.value = qty + 1;
             }
             
             // Update specific recommendations visually
             updateStudRecs();
             
             // Retrigger main logic loops implicitly
             calculateBtn.click();
        });
    }

    // Trigger MathJax re-render for newly injected LaTeX equations
    if (window.MathJax) {
        MathJax.typesetPromise([resultsContainer]).catch(err => console.error(err.message));
    }
});

// Init on load
document.addEventListener('DOMContentLoaded', () => {
    renderPierInputs();
    updateAspectRatios();
    updateStudRecs();
});
