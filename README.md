# MACRA Digital Postal and Courier Regulatory Information System (DPCRIS)

A full-stack regulatory web prototype built to digitize postal and courier oversight, e-waybill tracking, and consumer dispute resolution for the Malawi Communications Regulatory Authority (MACRA).

## Live Application
- **Live Demo:** https://macra-dpcris.onrender.com
*(Note: Hosted on Render's free tier—allow ~50 seconds for the server to wake up if it has been idle.)*

## Core Modules & Features
1. **Regulator Oversight Dashboard (MACRA):** Monitor licensed courier operators, audit national waybill volumes, issue new operator licenses, suspend non-compliant couriers, and resolve consumer disputes.
2. **Operator e-Waybill Portal:** Register shipments across Malawi and generate verifiable `MW-2026-XXXXX` e-waybills.
3. **Consumer & Public Verification:** Verify courier license validity, track parcels in real time using waybill numbers (`MW-2026-88412`, `MW-2026-88425`, or newly created ones), and lodge formal complaints.

## Tech Stack
- **Backend:** Node.js, Express, CORS
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Deployment:** GitHub + Render Cloud

## Running Locally
```bash
npm install
npm start
```open http://localhost:3000 in you browser
