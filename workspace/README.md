# Dar Property Workspace

Dar is a bilingual React and TypeScript portfolio app for managing a sample rental operation in Dubai and Riyadh. The overview, property portfolio, inquiry pipeline, viewing schedule, leases and rent ledger all use the same browser-local records. Currency totals and comparisons stay within a city.

## Run locally

```powershell
cd workspace
npm.cmd ci
npm.cmd run build
cd ..
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/admin/`. The built app lives in `admin/` so the same GitHub Pages deployment can serve it beside the public listings. `workspace/src/` contains the source. Rebuild `admin/` before publishing changes.

## Data and intelligence

- The workspace starts with fictional records. Changes persist in the current browser. Settings can export, validate and restore a JSON backup.
- The rent estimator uses a distance-weighted comparison of properties in the same city and property type. It shows the source properties and opens the proposed value in the editor for review.
- Inquiry matching filters available properties by city and budget and ranks them by the requested neighborhood, bedroom count and property type.
- Convert an inquiry into a lease to reserve the property, close the inquiry and create the monthly installments. Closing the lease releases the unit and voids unpaid installments after the close date. Backups from the first workspace version are migrated on import or load.
- Client proposals share only the selected property details, quoted rents, title and expiry in the link fragment. A recipient can switch languages, compare properties and print the snapshot on another device.
- The rent simulator compares current contracted rent and occupancy against a scenario based on selected vacant units and a price adjustment. It can export the scenario as CSV.
- Listing drafts can be built from the recorded facts in Arabic or English. Compatible browsers can optionally run an English draft with the built-in Prompt API. The workspace does not send prompts to an external application service.
- The public listings are a separate demo with their own sample data. This static deployment has no shared database, authentication, team permissions or live market feed.
