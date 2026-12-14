// Load needed tools
const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Allow JSON data and serve HTML files
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Sample list of licensed couriers in Malawi
let operators = [
  {
    id: 'LIC-MW-001',
    name: 'Malawi Posts Corporation (MPC)',
    category: 'Designated Public Postal Operator',
    bondMwk: 50000000,
    complianceScore: 96,
    status: 'Active',
    expiry: '2027-12-31'
  },
  {
    id: 'LIC-MW-002',
    name: 'Ampex Courier Services',
    category: 'Domestic Commercial Courier',
    bondMwk: 15000000,
    complianceScore: 94,
    status: 'Active',
    expiry: '2027-08-15'
  },
  {
    id: 'LIC-MW-003',
    name: 'G4S Courier Malawi',
    category: 'Domestic Commercial Courier',
    bondMwk: 20000000,
    complianceScore: 98,
    status: 'Active',
    expiry: '2027-11-30'
  },
  {
    id: 'LIC-MW-004',
    name: 'SOSOSO Courier Services',
    category: 'Domestic (Inter-City) Courier',
    bondMwk: 8000000,
    complianceScore: 79,
    status: 'Probation',
    expiry: '2027-03-20'
  },
  {
    id: 'LIC-MW-005',
    name: 'DHL Express Malawi',
    category: 'International Commercial Courier',
    bondMwk: 35000000,
    complianceScore: 99,
    status: 'Active',
    expiry: '2028-01-10'
  },
  {
    id: 'LIC-MW-006',
    name: 'Kwezy Bus Courier',
    category: 'Domestic (Inter-City) Courier',
    bondMwk: 7500000,
    complianceScore: 88,
    status: 'Active',
    expiry: '2027-06-30'
  }
];

// Sample list of parcels being tracked
let parcels = [
  {
    waybill: 'MW-2026-88412',
    operator: 'Ampex Courier Services',
    origin: 'Lilongwe (Area 3)',
    destination: 'Blantyre (Limbe)',
    postcode: '312225',
    weightKg: 4.5,
    status: 'In Transit',
    auditHash: '9f86d081884c7d659a2feaa0c55ad015',
    updatedAt: '2026-12-14 06:15 CAT'
  },
  {
    waybill: 'MW-2026-88419',
    operator: 'DHL Express Malawi',
    origin: 'Kamuzu Int. Airport',
    destination: 'Lilongwe (City Centre)',
    postcode: '207211',
    weightKg: 1.2,
    status: 'Delivered',
    auditHash: '4b227777d4dd1fc61c6f884f48641d02',
    updatedAt: '2026-12-14 05:40 CAT'
  },
  {
    waybill: 'MW-2026-88425',
    operator: 'SOSOSO Courier Services',
    origin: 'Mzuzu',
    destination: 'Zomba',
    postcode: '305104',
    weightKg: 12.0,
    status: 'Delayed - Flagged',
    auditHash: 'ef2d127de37b942baad06145e54b0c61',
    updatedAt: '2026-12-13 18:10 CAT'
  },
  {
    waybill: 'MW-2026-88430',
    operator: 'Malawi Posts Corporation (MPC)',
    origin: 'Mangochi',
    destination: 'Lilongwe',
    postcode: '201100',
    weightKg: 2.8,
    status: 'Customs & Security Cleared',
    auditHash: '7902699be42c8a8e46fbbb4501726517',
    updatedAt: '2026-12-14 06:30 CAT'
  }
];

// Sample list of customer complaints
let complaints = [
  {
    ticketId: 'CMP-2026-104',
    citizenName: 'Chisomo Banda',
    waybill: 'MW-2026-88425',
    operator: 'SOSOSO Courier Services',
    issue: 'Parcel delayed beyond 72-hour inter-city SLA without SMS alert.',
    daysOpen: 4,
    status: 'Under Investigation'
  },
  {
    ticketId: 'CMP-2026-098',
    citizenName: 'Thokozani Phiri',
    waybill: 'MW-2026-87901',
    operator: 'Ampex Courier Services',
    issue: 'Overcharged tariff outside approved MACRA domestic zone rate.',
    daysOpen: 12,
    status: 'Escalated to Legal'
  }
];

// Get all dashboard numbers and lists
app.get('/api/dashboard', (req, res) => {
  const totalBonds = operators.reduce((sum, op) => sum + Number(op.bondMwk), 0);
  const avgCompliance = Math.round(
    operators.reduce((sum, op) => sum + op.complianceScore, 0) / operators.length
  );
  res.json({
    kpis: {
      activeOperators: operators.filter(o => o.status === 'Active').length,
      totalOperators: operators.length,
      totalBondsMwk: totalBonds,
      trackedParcels: parcels.length,
      avgCompliance,
      openDisputes: complaints.filter(c => c.status !== 'Resolved').length
    },
    operators,
    parcels,
    complaints
  });
});

// Add a new licensed courier
app.post('/api/operators', (req, res) => {
  const { name, category, bondMwk } = req.body;
  if (!name || !category || !bondMwk) {
    return res.status(400).json({ error: 'Please fill in all fields.' });
  }
  const newOp = {
    id: `LIC-MW-00${operators.length + 1}`,
    name,
    category,
    bondMwk: Number(bondMwk),
    complianceScore: 100,
    status: 'Active',
    expiry: '2027-12-31'
  };
  operators.unshift(newOp);
  res.status(201).json(newOp);
});

// Suspend or activate a courier license
app.patch('/api/operators/:id/status', (req, res) => {
  const op = operators.find(o => o.id === req.params.id);
  if (!op) return res.status(404).json({ error: 'Courier not found' });
  op.status = op.status === 'Active' ? 'Suspended' : 'Active';
  res.json(op);
});

// Add a new parcel to track
app.post('/api/parcels', (req, res) => {
  const { operator, origin, destination, postcode, weightKg } = req.body;
  if (!operator || !origin || !destination) {
    return res.status(400).json({ error: 'Please fill in courier, start, and end city.' });
  }
  const waybill = `MW-2026-${Math.floor(10000 + Math.random() * 90000)}`;
  const auditHash = crypto
    .createHash('sha256')
    .update(`${waybill}-${operator}-${Date.now()}`)
    .digest('hex')
    .slice(0, 32);

  const newParcel = {
    waybill,
    operator,
    origin,
    destination,
    postcode: postcode || '207211',
    weightKg: Number(weightKg) || 1.0,
    status: 'Registered & Verified',
    auditHash,
    updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' CAT'
  };
  parcels.unshift(newParcel);
  res.status(201).json(newParcel);
});

// Save a new customer complaint
app.post('/api/complaints', (req, res) => {
  const { citizenName, waybill, operator, issue } = req.body;
  if (!citizenName || !operator || !issue) {
    return res.status(400).json({ error: 'Please fill in your name, courier, and problem.' });
  }
  const newTicket = {
    ticketId: `CMP-2026-${Math.floor(200 + Math.random() * 800)}`,
    citizenName,
    waybill: waybill || 'N/A',
    operator,
    issue,
    daysOpen: 0,
    status: 'Logged (21-Day SLA)'
  };
  complaints.unshift(newTicket);
  res.status(201).json(newTicket);
});

// Mark a customer complaint as solved
app.patch('/api/complaints/:ticketId/resolve', (req, res) => {
  const ticket = complaints.find(c => c.ticketId === req.params.ticketId);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  ticket.status = 'Resolved';
  res.json(ticket);
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});