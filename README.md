Feedlink — Firebase-based Link Feed App

This repository is a complete scaffold for a Feedlink web app using Firebase (Authentication, Firestore, Storage, Hosting, and optional Cloud Functions).

Features
- Email/password registration + login
- Email verification and profile editing
- SMS-based 2FA (client-side using Firebase Phone Auth)
- Firestore-backed feed: add, edit, delete, reorder (drag-and-drop)
- Upload profile photo to Firebase Storage
- Public, shareable feed URL per user (no auth required)
- Page visit and link click tracking in Firestore
- Admin panel to view users and deactivate/delete accounts (uses Firestore flags and optional Cloud Functions)

Important: You must add your Firebase project config to `js/firebase-config.js` before running.

Quick setup
1. Create a Firebase project at https://console.firebase.google.com
2. Enable Authentication (Email/Password and Phone), Firestore, and Storage in the console.
3. Add a Web App and copy the Firebase config object.
4. Paste the config into `js/firebase-config.js`.
5. Serve the files (you can use `firebase serve` or any static server).

Local testing (simple):
 - Open `index.html` in your browser or run a local static server.

Recommended deployment
 - Install Firebase CLI: `npm install -g firebase-tools`.
 - `firebase init` (choose Hosting, Firestore, Functions optionally)
 - `firebase deploy`.

Notes and production recommendations
- Email OTP sending and sensitive admin operations should be performed using Cloud Functions with proper credentials (examples included in `functions/`).
- For production phone auth, ensure you configure reCAPTCHA domains in Firebase console and proper phone authentication settings.
- Use security rules for Firestore and Storage (not provided here). Always restrict writes appropriately.

Files added
- `index.html` — Landing, register/login
- `dashboard.html` — User dashboard to manage feed and profile
<!-- `feed.html` — Public feed page for a user (no auth) (removed) -->
- `admin.html` — Admin panel (requires admin user flag in Firestore)
- `css/styles.css` — Basic responsive styles
- `js/firebase-config.js` — Firebase config placeholder
- `js/auth.js` — Auth helpers and 2FA flows
- `js/dashboard.js` — Feed CRUD and profile customization
- `js/feed.js` — Public feed rendering and click tracking
- `js/admin.js` — Admin utilities
- `functions/` — Example Cloud Functions (email OTP, delete user)

If you want, I can:
- Deploy this to Firebase Hosting (I can provide exact `firebase` CLI commands).
- Add Firestore/Storage security rules tailored to this app.
- Implement server-side email OTP Cloud Function to make email 2FA secure.

## Firebase Setup & Connection

Follow these steps to connect this project to your Firebase project. The app expects a file at `js/firebase-config.js` that exports or initializes Firebase with your project config.

1. Create a Firebase project
	- Go to https://console.firebase.google.com and create a new project (or use an existing one).

2. Enable required products
	- Authentication: enable **Email/Password** and **Phone** sign-in methods.
	- Firestore: create a Firestore database in production or test mode (set up proper rules later).
	- Storage: enable Firebase Storage for profile photos and file uploads.

3. Add a Web App and copy the config
	- In the Firebase console open Project Settings → General → Your apps → Add app (Web).
	- Copy the config object (looks like apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId).

4. Create `js/firebase-config.js`
	- Place this file in the `js/` folder. Replace the placeholder values with your project's values.

Example (compatible with the `*-compat.js` scripts already used in the project):

```js
// js/firebase-config.js
// Replace the values below with your Firebase app's config from the console
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Initialize Firebase (compat)
if (!window.firebase || !firebase.initializeApp) {
  console.warn('Firebase SDK not loaded — ensure you include the compat scripts in your HTML.');
} else {
  firebase.initializeApp(firebaseConfig);
  // Optional: get services you use globally
  window.db = firebase.firestore();
  window.auth = firebase.auth();
  window.storage = firebase.storage();
}
```

Notes:
- This repo references the compat SDKs (for example `firebase-app-compat.js`, `firebase-auth-compat.js`). Keep those script tags in your HTML so existing `js/*.js` files continue to work as-is.
- The sample above initializes `window.db`, `window.auth`, and `window.storage` so existing scripts that use `firebase` or `db` continue to work.

5. Configure reCAPTCHA for Phone Auth (important)
	- For phone authentication to work in production, configure reCAPTCHA domains under Authentication → Sign-in method → Phone in the Firebase Console. Add your localhost domain (for testing) and your production domain(s).

6. (Optional) Install Firebase CLI and run emulator / deploy
	- Install: `npm install -g firebase-tools`
	- Login: `firebase login`
	- Initialize (if you plan to host): `firebase init` (choose Hosting, Firestore, Functions as needed)
	- Serve locally with emulators: `firebase emulators:start` (recommended to test Firestore and Auth behavior)
	- Deploy: `firebase deploy --only hosting,firestore,functions`

7. Security rules & production notes
	- Add Firestore and Storage security rules that limit writes to authenticated users and validate ownership when editing/deleting feed items.
	- Move any admin-only operations (deleting users, elevated writes) into Cloud Functions with proper admin credentials.

If you'd like, I can create a `js/firebase-config.example.js` file with the snippet above, or wire `js/dashboard.js` to read live stats from Firestore. Which would you prefer next?

## Uploading Pictures (Profile photos / images)

This project uploads profile photos and other user files to Firebase Storage. The README above instructs you to enable Storage in the Firebase console — this section explains how to upload a picture from the browser and save the download URL to Firestore.

1. Add a file input to your HTML (already present in `dashboard.html`):

```html
<input id="photoFile" type="file" accept="image/*" />
```

2. Example client-side upload (compat SDK)

Place this code in a page script (for example in `js/dashboard.js` or a new `js/upload.js`). It uses the compat SDK references (`firebase.storage()`, `firebase.auth()`, `firebase.firestore()`) already initialized in `js/firebase-config.js` as instructed above.

```js
// Example: upload profile photo and save URL to Firestore
const fileInput = document.getElementById('photoFile');
if (fileInput) {
	fileInput.addEventListener('change', async (e) => {
		const file = e.target.files[0];
		if (!file) return;

		const user = firebase.auth().currentUser;
		if (!user) {
			alert('Please sign in to upload a profile photo.');
			return;
		}

		const uid = user.uid;
		const filename = `${Date.now()}_${file.name}`;
		const storageRef = firebase.storage().ref(`profiles/${uid}/${filename}`);

		// Start upload
		const uploadTask = storageRef.put(file);

		// Optional: progress monitoring
		uploadTask.on('state_changed', (snapshot) => {
			const percent = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
			console.log('Upload progress', percent + '%');
		}, (error) => {
			console.error('Upload failed', error);
			alert('Upload failed: ' + error.message);
		}, async () => {
			// Completed successfully, get download URL
			const downloadURL = await uploadTask.snapshot.ref.getDownloadURL();
			console.log('File available at', downloadURL);

			// Save the URL to the user's Firestore profile document
			// Adjust collection/doc path to match your app's schema
			await firebase.firestore().collection('users').doc(uid).set({
				photoURL: downloadURL
			}, { merge: true });

			// Optionally update the UI
			const img = document.getElementById('profilePhoto');
			if (img) img.src = downloadURL;
		});
	});
}
```

Notes & best practices
- Validate file type and file size on the client before uploading (e.g., max 5MB).
- Perform server-side validation if you accept uploads from unauthenticated users.
- Use Firestore/Storage security rules to ensure users can only write to their own `profiles/{uid}` path.
- Consider image resizing/cropping client-side before upload, or use Cloud Functions to process images after upload.

Example minimal Storage rule (start here, adapt for your needs):

```
service firebase.storage {
	match /b/{bucket}/o {
		match /profiles/{userId}/{allPaths=**} {
			allow read: if request.auth != null;
			allow write: if request.auth != null && request.auth.uid == userId;
		}
	}
}
```

If you want, I can add the above example code as a new `js/upload.js` file and wire it into `dashboard.html` so uploads work out of the box. Should I create that file for you now?

## Making an Admin Account

The app uses an `isAdmin` boolean on the user's Firestore document to gate admin features. There are two simple ways to make an existing user an admin:

1) Firebase Console (quickest)
	- Open the Firebase Console → Firestore Database → `users` collection.
	- Find the user's document (their `uid`) and click to edit the document.
	- Add a field named `isAdmin` (boolean) and set it to `true`.

2) Script using Firebase Admin SDK (recommended for repeatable ops)
	- Create a small Node.js script that uses the Firebase Admin SDK to promote a user.
	- Install: `npm install firebase-admin` and create a `promote-admin.js` file.

Example `promote-admin.js` (run from a secure admin machine):

```js
// promote-admin.js
const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json'); // download from Firebase Console

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

async function promote(uid){
  await db.collection('users').doc(uid).set({ isAdmin: true }, { merge: true });
  console.log('Promoted', uid);
}

const uid = process.argv[2];
if(!uid) { console.error('Usage: node promote-admin.js <uid>'); process.exit(1); }
promote(uid).catch(e=>{ console.error(e); process.exit(1); });
```

Run it like:

```bash
node promote-admin.js <USER_UID>
```

Notes and security
- Only trusted administrators should perform this operation. Do not expose any admin-promote endpoint publicly.
- Consider using a Cloud Function protected by IAM or an internal admin console behind authentication if you need an on-site workflow.
- After promoting a user, they will be able to access `admin.html` (the client enforces `isAdmin` checks and hides admin links for non-admins).

