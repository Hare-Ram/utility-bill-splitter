# Agent Instructions - Utility Bill Splitter

## Context & Architecture

- **Core Logic**: Located in `src/utils/calculations.js`. This is the "source of truth" for the bill splitting math.
- **UI Framework**: React 17 + MUI.
- **Build System**: Webpack 5 with Module Federation.
- **Deployment**: Firebase Hosting via GitHub Actions.

## Key Technical Details

- **Module Federation**:
  - Remote Name: `utility_bill_splitter`
  - Entry file: `remoteEntry.js`
  - Exposes: `./App`
  - Shared: `react`, `react-dom`
- **Development**: Dev server runs on `http://localhost:8080`.
- **Production**: Live site at `https://utility-bill-splitter.web.app`.

## Commands & Workflows

- **Install**: `npm install`
- **Start Dev Server**: `npm start`
- **Build Production**: `npm run build`
- **Manual Deploy**:
  1. `npm install -g firebase-tools`
  2. `firebase login`
  3. `npm run build`
  4. `firebase deploy --only hosting`

## Logic Nuances (Critical for Testing/Fixes)

- **Slab-wise Tariff**: `calculateTariff` processes slabs from highest to lowest.
- **Appliance Cost Calculation**:
  - Each user's appliance units are charged at the _average rate_ of the appliance block: `userUnits * (totalApplianceTariff / totalApplianceUnits)`.
- **Common Charges**:
  - `commonTariff = totalCharges - totalApplianceTariff`.
  - Divided equally among _all_ people (configured via "Total persons"), not just those with appliances.
- **Person Count**: Default is 4. This replaces previously hardcoded values.

## Files to Watch

- `src/utils/calculations.js`: Primary logic.
- `src/components/Home.js`: Main UI and integration of calculation logic.
- `config/webpack.*.js`: Build and Federation configuration.
- `firebase.json`: Hosting and deployment structure.
