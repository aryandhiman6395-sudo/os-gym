# GYM OS — Owner workspace
1. Install Node.js. Open this folder in VS Code and run `npm install`.
2. Create a Firebase project, enable Firestore and Authentication > Email/password. Create an owner user in Authentication. Register a web app and copy its API key.
3. Download a Firebase service account JSON into the project root as `serviceAccountKey.json`. Never share it or commit it.
4. Copy `.env.example` to `.env`, fill OWNER_EMAIL and FIREBASE_API_KEY. Set Firestore client rules to deny all reads/writes (server uses Admin SDK).
5. Run `npm start`, open http://localhost:3000 and sign in. Do not use Live Server.

Includes member CRUD, expiry status, manual renewal and freeze, attendance, payment and expense records, trainers, equipment, enquiries, analytics, JSON backup and restore, manual WhatsApp reminder links. Single owner, single gym. No sample records. Cloud data is stored in one Firestore document (small gym prototype, 700 KB request cap). Concurrent writes use version checking. Deploy behind HTTPS. Automatic WhatsApp sending, QR scanning, invoices and multi-branch support are not included. Freeze is a status toggle, not an automatic extension. Payment records are manual, not payment processing. Firebase credentials and live integration must be tested by the owner.

Restored build: includes automatic renewal, mobile menu and owner profile/QR settings. Use the same Firebase project and owner UID to access existing records. Rotate any previously exposed service account key. QR verification is manual. Live integration not tested.
