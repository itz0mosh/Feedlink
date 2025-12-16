/**
 * Firestore seed script
 *
 * Usage:
 * 1) Create a Firebase service account JSON and set the env var:
 *    $env:GOOGLE_APPLICATION_CREDENTIALS = 'C:\path\to\serviceAccount.json'  (PowerShell)
 * 2) Install dependencies: `npm install firebase-admin` in this folder or globally.
 * 3) Run: `node scripts/seedFirestore.js`
 *
 * This script will create sample users (docs only), sample links, and flag one user as admin.
 */

const admin = require('firebase-admin');

try{
  admin.initializeApp({ credential: admin.credential.applicationDefault() });
}catch(e){
  console.error('Failed to initialize firebase-admin. Be sure GOOGLE_APPLICATION_CREDENTIALS is set.');
  process.exit(1);
}

const db = admin.firestore();

async function seed(){
  console.log('Seeding Firestore with sample data...');

  // Sample users
  const users = [
    { uid: 'exampleUser1', displayName: 'Green Grocers', email: 'producer@example.com', isAdmin:false, active:true, pageTitle:'Green Grocers — Feed', visits:0 },
    { uid: 'adminUser', displayName: 'Admin', email: 'admin@example.com', isAdmin:true, active:true, pageTitle:'Admin Dashboard', visits:0 }
  ];

  for(const u of users){
    await db.collection('users').doc(u.uid).set({
      displayName: u.displayName,
      email: u.email,
      isAdmin: !!u.isAdmin,
      active: !!u.active,
      pageTitle: u.pageTitle,
      visits: u.visits,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log('Wrote user', u.uid);
  }

  // Sample links for exampleUser1
  const links = [
    { title: 'Vegetable Scraps', url: 'https://example.com/veg-scraps', order:0, clicks:0 },
    { title: 'Bread Ends', url: 'https://example.com/bread-ends', order:1, clicks:0 }
  ];
  const colRef = db.collection('users').doc('exampleUser1').collection('links');
  for(const l of links){
    await colRef.add(Object.assign({}, l, { createdAt: admin.firestore.FieldValue.serverTimestamp() }));
    console.log('Added link', l.title);
  }

  console.log('Seed complete.');
}

seed().catch(err=>{ console.error(err); process.exit(1); });
