// Authentication helpers
const { auth, db } = window.fb || {};

/* Mock/dev auth mode — set `window.MOCK_AUTH = true` in `js/firebase-config.js` for local testing without Firebase.
   This will override register/login/logout/updateProfileData/verifyOtp/isAdminUser with in-memory/localStorage mocks. */
function _mockSaveUser(u){ try{ localStorage.setItem('mockUser', JSON.stringify(u)); }catch(e){} }
function _mockGetUser(){ try{ return JSON.parse(localStorage.getItem('mockUser')); }catch(e){ return null } }
function _mockClear(){ try{ localStorage.removeItem('mockUser'); }catch(e){} }

if(window.MOCK_AUTH){
  window.register = async (email, password, displayName) => {
    const user = { uid: 'mock-'+Date.now(), email, displayName, emailVerified: true, twoFactor:false };
    _mockSaveUser(user);
    // create a minimal local user doc as well for UI flows
    try{ localStorage.setItem('mockUserDoc', JSON.stringify({ displayName, email, createdAt: new Date().toISOString(), isAdmin:false, active:true, pageTitle: displayName+"'s links", visits:0 })); }catch(e){}
    return { user };
  };

  window.login = async (email, password) => {
    const user = _mockGetUser();
    if(!user || user.email !== email) throw new Error('Mock: invalid credentials');
    return { user };
  };

  window.logout = async () => { _mockClear(); return; };

  window.updateProfileData = async (uid, updates) => {
    const doc = JSON.parse(localStorage.getItem('mockUserDoc')||'{}');
    Object.assign(doc, updates);
    localStorage.setItem('mockUserDoc', JSON.stringify(doc));
    const user = _mockGetUser(); if(user) Object.assign(user, updates); _mockSaveUser(user);
  };

  window.setupRecaptcha = ()=>{ /* no-op in mock */ };
  window.sendPhoneOtp = async (phone)=>{ return { mock: true }; };
  window.verifyOtp = async (code)=>{ const user = _mockGetUser(); if(user){ user.twoFactor = true; _mockSaveUser(user); } return { verified:true }; };

  window.isAdminUser = async (uid)=>{ const doc = JSON.parse(localStorage.getItem('mockUserDoc')||'{}'); return !!doc.isAdmin; };

} else {
  // Real Firebase-backed implementations
  async function register(email, password, displayName){
    const userCred = await auth.createUserWithEmailAndPassword(email, password);
    await userCred.user.updateProfile({ displayName });
    await userCred.user.sendEmailVerification();
    // Create user doc
    await db.collection('users').doc(userCred.user.uid).set({
      displayName, email, createdAt: firebase.firestore.FieldValue.serverTimestamp(), isAdmin:false, active:true, pageTitle: displayName + "'s links", visits:0
    });
    return userCred;
  }

  async function login(email,password){
    const res = await auth.signInWithEmailAndPassword(email,password);
    const user = res.user;
    if(!user.emailVerified){
      // still allow but warn — app requires verification for full features
      console.warn('Email not verified');
    }
    // ensure user doc exists
    const docRef = db.collection('users').doc(user.uid);
    const doc = await docRef.get();
    if(!doc.exists){
      await docRef.set({displayName:user.displayName||'', email:user.email, createdAt: firebase.firestore.FieldValue.serverTimestamp(), isAdmin:false, active:true, pageTitle: user.displayName||'My Links', visits:0});
    }
    return res;
  }

  function logout(){
    return auth.signOut();
  }

  // Profile update
  async function updateProfileData(uid, {displayName,pageTitle,bgColor,photoUrl}){
    const updates = {};
    if(displayName) updates.displayName = displayName;
    if(pageTitle) updates.pageTitle = pageTitle;
    if(bgColor) updates.bgColor = bgColor;
    if(photoUrl) updates.photoUrl = photoUrl;
    await db.collection('users').doc(uid).set(updates,{merge:true});
  }

  // 2FA via SMS (client-side flow using Phone Auth)
  let currentConfirmation = null;
  function setupRecaptcha(containerId='recaptcha-container'){
    window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier(containerId, {size:'invisible'});
  }

  async function sendPhoneOtp(phoneNumber){
    if(!window.recaptchaVerifier) setupRecaptcha();
    const confirmation = await auth.signInWithPhoneNumber(phoneNumber, window.recaptchaVerifier);
    currentConfirmation = confirmation;
    return confirmation;
  }

  async function verifyOtp(code){
    if(!currentConfirmation) throw new Error('No OTP request in progress');
    const result = await currentConfirmation.confirm(code);
    // link phone credential to current user if logged in
    const user = auth.currentUser;
    if(user){
      try{
        await user.linkWithCredential(result.credential);
      }catch(e){
        console.warn('linkWithCredential failed',e.message);
      }
      // mark 2FA verified in Firestore
      await db.collection('users').doc(user.uid).set({twoFactor:true},{merge:true});
    }
    return result;
  }

  // Admin helper: check admin flag
  async function isAdminUser(uid){
    const doc = await db.collection('users').doc(uid).get();
    return doc.exists && doc.data().isAdmin === true;
  }

  // Expose real functions
  window.register = register;
  window.login = login;
  window.logout = logout;
  window.updateProfileData = updateProfileData;
  window.setupRecaptcha = setupRecaptcha;
  window.sendPhoneOtp = sendPhoneOtp;
  window.verifyOtp = verifyOtp;
  window.isAdminUser = isAdminUser;

  // On page load, update any "stats" nav links to point to admin dashboard if user is admin.
  document.addEventListener('DOMContentLoaded', async ()=>{
    const adminLinks = document.querySelectorAll('[data-admin-href]');
    if(!adminLinks || adminLinks.length===0) return;
    try{
      // Mock path: read mockUserDoc
      if(window.MOCK_AUTH){
        const doc = JSON.parse(localStorage.getItem('mockUserDoc')||'{}');
        if(doc && doc.isAdmin){
          adminLinks.forEach(a=> a.href = a.dataset.adminHref);
        } else {
          // hide admin-only links in mock mode
          adminLinks.forEach(a=> a.style.display = 'none');
        }
        return;
      }

      // Real path: check signed-in user
      let uid = null;
      if(typeof auth !== 'undefined' && auth && auth.currentUser){ uid = auth.currentUser.uid; }
      if(!uid && window.firebase && firebase.auth && firebase.auth().currentUser){ uid = firebase.auth().currentUser.uid; }
      if(!uid) {
        adminLinks.forEach(a=> a.style.display = 'none');
        return;
      }
      const isAdmin = await isAdminUser(uid);
      if(isAdmin) {
        adminLinks.forEach(a=> a.href = a.dataset.adminHref);
      } else {
        adminLinks.forEach(a=> a.style.display = 'none');
      }
    }catch(e){ console.warn('admin link check failed', e); }
  });
}
