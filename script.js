/* --- STATE MANAGEMENT --- */
const state = {
    employees: [],
    totalEmployees: 500,
    distribution: {
        A5: 10, B4: 25, C3: 50, D2: 10, E1: 5
    },
    financials: {
        budget: 2500000, // $2.5M
        spent: 0
    },
    isRated: false,
    sortDir: 1 // 1 for asc, -1 for desc
};

/* --- CONSTANTS & CONFIG --- */
const DEPARTMENTS = ['Engineering', 'Sales', 'Marketing', 'HR', 'Operations'];
const LOCATIONS = ['New York', 'London', 'Singapore', 'Berlin', 'Tokyo'];
const MANAGERS = ['Sarah Connor', 'John Wick', 'Ellen Ripley', 'Tony Stark', 'Bruce Wayne'];

// DOM Elements
const elTableBody = document.getElementById('table-body');
const elSalaryBody = document.getElementById('salary-body');
const elTotalInput = document.getElementById('total-employees-input');
const elProgressBar = document.getElementById('progress-bar');
const elOverlay = document.getElementById('processing-overlay');
const elProjectedCost = document.getElementById('projected-cost');
const elBudgetVariance = document.getElementById('budget-variance');

/* --- 1. INITIALIZATION & LOGIN --- */

function init() {
    // 1. Sync Budget Display initially
    document.getElementById('budget-display').innerText = `$${(state.financials.budget / 1000000).toFixed(1)}M`;

    // 2. Event Listeners for Configuration
    elTotalInput.addEventListener('change', (e) => {
        state.totalEmployees = parseInt(e.target.value) || 500;
        generateData();
        updateDistributionCounts();
    });

    ['a5', 'b4', 'c3', 'd2', 'e1'].forEach(key => {
        document.getElementById(`input-${key}`).addEventListener('input', updateDistributionCounts);
    });

    // 3. Initial Data Load
    generateData();
    updateDistributionCounts();
}

function handleLogin(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Authenticating...';
    
    setTimeout(() => {
        document.getElementById('login-view').style.opacity = '0';
        setTimeout(() => {
            document.getElementById('login-view').classList.add('hidden');
            document.querySelector('.app-container').classList.remove('hidden');
            startSlider();
        }, 500);
    }, 1500);
}

/* --- 2. DATA GENERATION --- */

function generateData() {
    state.employees = [];
    elTableBody.innerHTML = ''; 

    for (let i = 0; i < state.totalEmployees; i++) {
        // Generate 12 months data
        const scores = Array.from({length: 12}, () => (Math.random() * (100 - 60) + 60).toFixed(2));
        const avg = (scores.reduce((a, b) => parseFloat(a) + parseFloat(b), 0) / 12).toFixed(2);
        
        state.employees.push({
            id: `EMP-${1000 + i}`,
            name: `Employee ${i + 1}`,
            dept: DEPARTMENTS[Math.floor(Math.random() * DEPARTMENTS.length)],
            loc: LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)],
            manager: MANAGERS[Math.floor(Math.random() * MANAGERS.length)],
            average: parseFloat(avg),
            currentSalary: Math.floor(Math.random() * (120000 - 60000) + 60000),
            rating: null,
            hike: 0,
            revisedSalary: 0
        });
    }
    renderTable();
}

/* --- 3. RENDERING --- */

function renderTable() {
    const fragment = document.createDocumentFragment();

    state.employees.forEach(emp => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><div style="font-weight:600">${emp.name}</div></td>
            <td style="font-family:monospace; color:#888">${emp.id}</td>
            <td>${emp.dept} <br> <span style="font-size:0.75rem; color:#666">${emp.loc}</span></td>
            <td>${emp.manager}</td>
            <td style="color: var(--neon-cyan); font-weight:bold">${emp.average}%</td>
            <td>${emp.rating ? `<span class="badge badge-${emp.rating}">${emp.rating}</span>` : '<span style="color:#555">-</span>'}</td>
        `;
        fragment.appendChild(tr);
    });
    
    elTableBody.innerHTML = '';
    elTableBody.appendChild(fragment);
}

function updateDistributionCounts() {
    let totalPct = 0;
    ['a5', 'b4', 'c3', 'd2', 'e1'].forEach(key => {
        const val = parseInt(document.getElementById(`input-${key}`).value) || 0;
        // Strict key mapping
        state.distribution[key.toUpperCase()] = val;
        totalPct += val;
        
        const count = Math.round((val / 100) * state.totalEmployees);
        document.getElementById(`count-${key}`).innerText = `${count} HC`;
    });

    const valMsg = document.getElementById('validation-msg');
    valMsg.innerText = `Total: ${totalPct}%`;
    valMsg.style.color = totalPct === 100 ? '#0aff60' : '#ff2a2a';
}

/* --- 4. RATING LOGIC --- */

function startRatingProcess() {
    // 1. Validation using fresh DOM values
    const sum = ['a5', 'b4', 'c3', 'd2', 'e1']
        .reduce((acc, key) => acc + (parseInt(document.getElementById(`input-${key}`).value) || 0), 0);

    if(sum !== 100) { alert("Distribution must equal 100%"); return; }

    // 2. RESET SPENT (Critical Fix)
    state.financials.spent = 0;

    elOverlay.classList.remove('hidden');
    let progress = 0;
    
    const interval = setInterval(() => {
        progress += (100 / 300); 
        elProgressBar.style.width = `${progress}%`;
        
        if(progress > 20) document.getElementById('process-status').innerText = "Normalizing Bell Curve...";
        if(progress > 50) document.getElementById('process-status').innerText = "Calculating Standard Deviation...";
        
        if(progress >= 100) {
            clearInterval(interval);
            finalizeRatings();
        }
    }, 100); 
}

function finalizeRatings() {
    // Sort by performance first (Best to Worst)
    state.employees.sort((a, b) => b.average - a.average);

    let currentIndex = 0;
    const tiers = ['A5', 'B4', 'C3', 'D2', 'E1'];
    
    tiers.forEach(tier => {
        const pct = state.distribution[tier];
        const count = Math.round((pct / 100) * state.totalEmployees);
        
        // Hikes configuration
        let hikePct = 0;
        if(tier === 'A5') hikePct = 12;
        else if(tier === 'B4') hikePct = 8;
        else if(tier === 'C3') hikePct = 4;
        else if(tier === 'D2') hikePct = 1;

        for(let i = 0; i < count && currentIndex < state.employees.length; i++) {
            const emp = state.employees[currentIndex];
            emp.rating = tier;
            emp.hike = hikePct;
            
            const hikeAmount = emp.currentSalary * (hikePct / 100);
            emp.revisedSalary = emp.currentSalary + hikeAmount;
            
            // Accumulate Spent
            state.financials.spent += hikeAmount;

            currentIndex++;
        }
    });

    elOverlay.classList.add('hidden');
    state.isRated = true;
    renderTable();
    updateFinancialDashboard();
    prepareSalaryTable();
}

function updateFinancialDashboard() {
    elProjectedCost.innerText = `$${(state.financials.spent / 1000000).toFixed(2)}M`;
    const variance = state.financials.budget - state.financials.spent;
    elBudgetVariance.innerText = `$${(variance / 1000000).toFixed(2)}M`;
    
    elBudgetVariance.style.color = variance >= 0 ? 'var(--neon-green)' : 'var(--neon-red)';
}

/* --- 5. SORTING (REAL IMPLEMENTATION) --- */

function sortTable(key) {
    state.sortDir *= -1; // Toggle direction
    
    state.employees.sort((a, b) => {
        let valA = a[key];
        let valB = b[key];
        
        if (typeof valA === 'string') {
            valA = valA.toLowerCase();
            valB = valB.toLowerCase();
        }
        
        if (valA < valB) return -1 * state.sortDir;
        if (valA > valB) return 1 * state.sortDir;
        return 0;
    });
    
    renderTable();
}

/* --- 6. SALARY RELEASE --- */

function prepareSalaryTable() {
    // Only count employees who actually have a rating
    const ratedEmployees = state.employees.filter(e => e.rating);
    document.getElementById('letters-pending').innerText = ratedEmployees.length;
    document.getElementById('letters-sent').innerText = '0';
    
    const fragment = document.createDocumentFragment();
    ratedEmployees.forEach(emp => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${emp.name}</td>
            <td>${emp.id}</td>
            <td><span class="badge badge-${emp.rating}">${emp.rating}</span></td>
            <td>$${emp.currentSalary.toLocaleString()}</td>
            <td style="color: var(--neon-cyan)">${emp.hike}%</td>
            <td style="color: var(--neon-green); font-weight:bold;">$${emp.revisedSalary.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
            <td class="status-cell">PENDING</td>
        `;
        fragment.appendChild(tr);
    });
    elSalaryBody.innerHTML = '';
    elSalaryBody.appendChild(fragment);
}

async function startLetterRelease() {
    if(!state.isRated) { alert("Generate Ratings first!"); return; }
    
    const rows = Array.from(elSalaryBody.querySelectorAll('tr'));
    let sentCount = 0;
    const total = rows.length;

    for (const row of rows) {
        row.classList.add('fly-away');
        row.querySelector('.status-cell').innerText = "SENT";

        sentCount++;
        document.getElementById('letters-sent').innerText = sentCount;
        document.getElementById('letters-pending').innerText = total - sentCount;

        await new Promise(r => setTimeout(r, 50)); 
    }

    setTimeout(() => {
        document.getElementById('salary-table').classList.add('hidden');
        document.getElementById('release-complete-msg').classList.remove('hidden');
    }, 1000);
}

/* --- 7. SLIDER --- */
let currentSlide = 0;
function startSlider() {
    setInterval(() => {
        const slides = document.querySelectorAll('.slide');
        slides[currentSlide].classList.remove('active-slide');
        currentSlide = (currentSlide + 1) % slides.length;
        slides[currentSlide].classList.add('active-slide');
    }, 4000); 
}

function switchTab(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.getElementById(viewId).classList.remove('hidden');
    document.getElementById(viewId).classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    event.currentTarget.classList.add('active');
}

// Start
window.addEventListener('DOMContentLoaded', init);