// Store loaded data here
let state = { operators: [], parcels: [], complaints: [] };

// Switch tabs when clicked
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`view-${btn.dataset.view}`).classList.add('active');
  });
});

// Show small popup message
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

// Open or close popup window
function toggleModal(id, open) {
  document.getElementById(id).classList.toggle('open', open);
}

// Format Kwacha in millions
function formatMwk(amount) {
  return 'MWK ' + (amount / 1000000).toFixed(1) + 'M';
}

// Load all data from server
async function loadDashboard() {
  const res = await fetch('/api/dashboard');
  const data = await res.json();
  state = data;

  // Fill top numbers
  document.getElementById('kpi-operators').textContent =
    `${data.kpis.activeOperators} / ${data.kpis.totalOperators}`;
  document.getElementById('kpi-bonds').textContent = formatMwk(data.kpis.totalBondsMwk);
  document.getElementById('kpi-parcels').textContent = data.kpis.trackedParcels;
  document.getElementById('kpi-compliance').textContent = `${data.kpis.avgCompliance}% SLA`;
  document.getElementById('kpi-disputes-sub').textContent =
    `${data.kpis.openDisputes} open customer tickets`;

  // Draw tables and lists
  renderOperators(data.operators);
  renderParcels(data.parcels);
  renderComplaints(data.complaints);
  populateOperatorSelects(data.operators);
}

// Draw couriers table
function renderOperators(list) {
  const tbody = document.getElementById('operators-tbody');
  tbody.innerHTML = list.map(op => {
    const isActive = op.status === 'Active';
    return `
      <tr>
        <td><strong>${op.id}</strong></td>
        <td>${op.name}</td>
        <td>${op.category}</td>
        <td>${formatMwk(op.bondMwk)}</td>
        <td>${op.complianceScore}%</td>
        <td><span class="status-pill ${isActive ? 'status-active' : 'status-warn'}">${op.status}</span></td>
        <td>
          <button class="btn btn-sm ${isActive ? 'btn-crimson' : 'btn-primary'}"
            onclick="toggleOperatorStatus('${op.id}')">
            ${isActive ? 'Suspend' : 'Activate'}
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// Draw parcels table
function renderParcels(list) {
  const tbody = document.getElementById('parcels-tbody');
  tbody.innerHTML = list.map(p => {
    const isFlagged = p.status.toLowerCase().includes('delayed');
    return `
      <tr>
        <td><strong>${p.waybill}</strong></td>
        <td>${p.operator}</td>
        <td>${p.origin} &rarr; ${p.destination}</td>
        <td>${p.postcode}</td>
        <td><span class="status-pill ${isFlagged ? 'status-warn' : 'status-active'}">${p.status}</span></td>
        <td><span class="hash-code">${p.auditHash.slice(0, 14)}...</span></td>
        <td>${p.updatedAt}</td>
      </tr>
    `;
  }).join('');
}

// Draw complaints list
function renderComplaints(list) {
  const container = document.getElementById('complaints-list');
  container.innerHTML = list.map(c => `
    <div class="dispute-item">
      <div class="dispute-top">
        <strong>${c.ticketId} &bull; ${c.operator}</strong>
        <span>Day ${c.daysOpen}/21 &bull; ${c.status}</span>
      </div>
      <p style="font-size:0.86rem; margin-bottom:8px;">${c.issue} <em>(Customer: ${c.citizenName})</em></p>
      ${c.status !== 'Resolved'
        ? `<button class="btn btn-sm btn-primary" onclick="resolveTicket('${c.ticketId}')">Mark Solved</button>`
        : `<span class="status-pill status-active">Closed</span>`}
    </div>
  `).join('');
}

// Fill courier dropdown menus
function populateOperatorSelects(list) {
  const options = list.map(op => `<option value="${op.name}">${op.name} (${op.status})</option>`).join('');
  document.getElementById('op-select').innerHTML = options;
  document.getElementById('cmp-operator').innerHTML = options;
}

// Filter parcels when typing in search box
document.getElementById('parcel-search').addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  const filtered = state.parcels.filter(p =>
    p.waybill.toLowerCase().includes(q) ||
    p.operator.toLowerCase().includes(q) ||
    p.origin.toLowerCase().includes(q) ||
    p.destination.toLowerCase().includes(q)
  );
  renderParcels(filtered);
});

// Suspend or activate a courier
async function toggleOperatorStatus(id) {
  await fetch(`/api/operators/${id}/status`, { method: 'PATCH' });
  showToast(`Updated status for ${id}`);
  loadDashboard();
}

// Resolve a customer complaint
async function resolveTicket(ticketId) {
  await fetch(`/api/complaints/${ticketId}/resolve`, { method: 'PATCH' });
  showToast(`Ticket ${ticketId} marked solved.`);
  loadDashboard();
}

// Save new license form
document.getElementById('license-form').addEventListener('submit', async e => {
  e.preventDefault();
  await fetch('/api/operators', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('lic-name').value,
      category: document.getElementById('lic-category').value,
      bondMwk: document.getElementById('lic-bond').value
    })
  });
  e.target.reset();
  toggleModal('licenseModal', false);
  showToast('New license added!');
  loadDashboard();
});

// Save new parcel form
document.getElementById('parcel-form').addEventListener('submit', async e => {
  e.preventDefault();
  const res = await fetch('/api/parcels', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      operator: document.getElementById('op-select').value,
      origin: document.getElementById('op-origin').value,
      destination: document.getElementById('op-dest').value,
      postcode: document.getElementById('op-postcode').value,
      weightKg: document.getElementById('op-weight').value
    })
  });
  const created = await res.json();
  e.target.reset();
  showToast(`Waybill ${created.waybill} created!`);
  loadDashboard();
});

// Save new complaint form
document.getElementById('complaint-form').addEventListener('submit', async e => {
  e.preventDefault();
  const res = await fetch('/api/complaints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      citizenName: document.getElementById('cmp-name').value,
      operator: document.getElementById('cmp-operator').value,
      waybill: document.getElementById('cmp-waybill').value,
      issue: document.getElementById('cmp-issue').value
    })
  });
  const ticket = await res.json();
  e.target.reset();
  showToast(`Complaint saved! ID: ${ticket.ticketId}`);
  loadDashboard();
});

// Search parcel on public page
function publicTrack() {
  const query = document.getElementById('public-track-input').value.trim().toUpperCase();
  const box = document.getElementById('public-track-result');
  const parcel = state.parcels.find(p => p.waybill.toUpperCase() === query);
  if (!parcel) {
    box.innerHTML = `<span style="color:#fca5a5;">No parcel found for <strong>${query}</strong>. Check the number and try again.</span>`;
    return;
  }
  const op = state.operators.find(o => o.name === parcel.operator);
  box.innerHTML = `
    <strong>Waybill ${parcel.waybill} &mdash; ${parcel.status}</strong><br/>
    Courier: <strong>${parcel.operator}</strong> (License: <em>${op ? op.status : 'Verified'}</em>)<br/>
    Route: ${parcel.origin} &rarr; ${parcel.destination} (Postcode: ${parcel.postcode})<br/>
    Security Code: <code>${parcel.auditHash}</code>
  `;
}

// Start loading data when page opens
loadDashboard();