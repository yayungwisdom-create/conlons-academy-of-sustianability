/* Shared Firebase settings for the public website and the admin dashboard.
   The web API key below is NOT a secret - it only identifies the project.
   Access is controlled by database.rules.json and Firebase Authentication. */
window.CABS_CONFIG = {
  firebase: {
    apiKey: "AIzaSyCoMkKGlTeiX5Ma3NBggUhcDRXmvMK5D7g",
    authDomain: "conlons-academy.firebaseapp.com",
    databaseURL: "https://conlons-academy-default-rtdb.firebaseio.com",
    projectId: "conlons-academy",
    storageBucket: "conlons-academy.firebasestorage.app",
    messagingSenderId: "377801332507",
    appId: "1:377801332507:web:8377670b027b0cd372a5be",
    measurementId: "G-1TEKJBQTNB"
  },
  /* Only these accounts may open the dashboard. Keep identical to database.rules.json */
  adminEmails: ["conlonsacademy@gmail.com"],
  /* Optional extra e-mail copy of every submission (FormSubmit). Set to "" to turn off. */
  notifyEmail: "conlonsacademy@gmail.com",
  /* Ask FormSubmit to send the applicant an automatic acknowledgement e-mail (needs the sender to give an email address). */
  autoReply: true
};
window.CABS_DB = function () {
  if (!window.firebase) return null;
  if (!firebase.apps.length) firebase.initializeApp(window.CABS_CONFIG.firebase);
  return firebase.database();
};
