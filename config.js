// Firebase web config for Café Lab sync (public by design; access is controlled by firestore.rules).
window.BICA_FIREBASE={
  apiKey:"AIzaSyB-huynQnaZBGmVDCSXHhTDMSndavFgoRk",
  authDomain:"cafe-lab-6fd23.firebaseapp.com",
  projectId:"cafe-lab-6fd23",
  storageBucket:"cafe-lab-6fd23.firebasestorage.app",
  messagingSenderId:"979873187518",
  appId:"1:979873187518:web:572333eebb7ab49762c0ef",
  // Staff logins are e-mail/password accounts at <username>@staffDomain. staff.cafelab.invalid can never
  // receive mail (RFC 6761), so nobody can take over a staff login with "forgot password".
  // Switch to "staff.cafelab.app" only once the owner owns cafelab.app and has published a null MX
  // record for staff.cafelab.app (so it can't receive mail either). Old logins on the other domain keep working.
  staffDomain:"staff.cafelab.invalid",
  // Subscriptions (Mollie, through the Cloud Functions in functions/). Turn on only after the functions are
  // deployed (README "Payments"). test:true shows "test mode" while the server uses a Mollie test key.
  // vat: the VAT % added to the prices shown (must match BILLING_VAT_PERCENT on the server).
  billing:{enabled:false,test:true,vat:21}
};
