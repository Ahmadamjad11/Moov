# Moov — Fabric Inventory

A mobile-first, Arabic-first fabric inventory and cutting-usage system for zebra and roller-blind workshops.

## Current phase

The first phase focuses on the interface and core inventory workflow:
- Dashboard for workshop owners and staff.
- Fabric models and shades.
- Individual fabric rolls and available meter quantities.
- Withdrawals from a selected roll.
- Staff permissions and an activity history.
- Excel import/export for inventory.

## Deferred for a later phase

- Offline data entry and multi-device synchronization.
- Background synchronization and conflict handling.

For now, the system will be developed and tested as an online-first application. No real stock data should be entered until authentication, database persistence, permissions, and backups have been implemented and tested.

## Technical direction

- React + TypeScript + Vite.
- Progressive Web App foundation for phones and computers.
- Arabic RTL by default, with English and light/dark themes.
- Central database and authentication will be added before real-world use.

## Important inventory rules

- Every roll is tracked individually.
- A withdrawal reduces the selected roll's available meters.
- Fabric offcuts are not tracked in the first phase. Reusing an offcut does not create another stock deduction.
- A withdrawal can be edited only on the same day, according to the agreed permissions.
