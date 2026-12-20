MONEY MANAGER PWA
=================

WHAT IS INCLUDED
- Mobile-first installable PWA with bottom navigation
- Income and expense entry
- Expense payment types: Cash, HDFC CC, ICICI CC
- Add/remove custom payment types
- Current-month dashboard and payment-type totals/counts
- Transaction list filters: month, type, payment type, search
- Delete individual transaction
- Export monthly Excel (.xlsx)
- Print monthly report / Save as PDF
- Download monthly text report
- Export/import complete JSON backup
- Clear all transaction records
- 4-digit local PIN gate
- IndexedDB storage and service worker offline shell

RUN LOCALLY
1. Extract the ZIP to a folder.
2. Open a terminal/command prompt in the MoneyManager folder.
3. Start a static local web server. This is NOT a backend; it only serves files.
   Python example:  python -m http.server 8000
   Or use VS Code Live Server.
4. Open http://localhost:8000 in Chrome/Edge.
5. Set your 4-digit PIN on first launch.

INSTALL ON ANDROID
1. Host the folder on an HTTPS static host (for example GitHub Pages or another static web host).
2. Open the HTTPS URL in Chrome on Android.
3. Use browser menu > Install app / Add to Home screen.

IMPORTANT LIMITATIONS
- A PWA and service worker cannot be reliably installed by opening index.html as file://.
- No application backend is used. IndexedDB stays in the browser/device profile.
- Excel export uses SheetJS from a CDN and therefore needs internet for the library on first use. For fully offline Excel export, download xlsx.full.min.js and reference it locally.
- jQuery is also loaded from a CDN. For full offline operation after first load, vendor the jQuery file locally as well. The service worker caches same-origin app files; external CDN libraries may not be available offline unless cached by the browser.
- Browser data can be cleared by the user or browser storage policies. Export JSON backups regularly.
- PIN is a simple local access gate and obfuscation hash, not strong encryption. It does not encrypt the IndexedDB database. Do not use this for highly sensitive financial records.
- PDF is generated through the browser print dialog: choose "Save as PDF".
- The "Clear all transaction data" button deletes transactions only and preserves PIN/payment types. "Reset PIN and clear local data" clears all app settings and transactions.

DATA
IndexedDB database: MoneyManagerDB
Object stores: transactions, settings
No data is sent to a server by this app. External CDN requests load jQuery and SheetJS libraries.
