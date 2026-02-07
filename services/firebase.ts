import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import 'firebase/compat/database';

// The standard Firebase JS SDK works in React Native for many features.
// For more advanced native features (e.g., Phone Auth, Crashlytics),
// you might consider using the `react-native-firebase` library in the future.
// For now, this is correct for email/password, Google Sign-In, and Firestore.

// IMPORTANT: Your app will not function until you replace these placeholder values
// with your actual Firebase project configuration. You can get this from your
// Firebase project's settings page (Project Settings > General > Your apps).
const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE",
  authDomain: "YOUR_AUTH_DOMAIN_HERE",
  projectId: "YOUR_PROJECT_ID_HERE",
  storageBucket: "YOUR_STORAGE_BUCKET_HERE",
  messagingSenderId: "YOUR_SENDER_ID_HERE",
  appId: "YOUR_APP_ID_HERE",
  databaseURL: "YOUR_DATABASE_URL_HERE" // Add your Realtime Database URL
};

// For the IoT switches to work, your Realtime Database should have this structure:
/*
{
  "devices": {
    "fan-living-ceiling": { "state": { "isOn": false } },
    "light-living-main": { "state": { "isOn": true } },
    "light-kitchen-counter": { "state": { "isOn": true } },
    "light-cabin-porch": { "state": { "isOn": false } }
  }
}
*/

// Initialize Firebase
if (!firebase.apps.length) {
    if (firebaseConfig.apiKey === "YOUR_API_KEY_HERE") {
        console.error("FIREBASE NOT CONFIGURED: Please replace placeholder values in services/firebase.ts with your actual Firebase project configuration. The application will not function correctly until this is done.");
    }
    firebase.initializeApp(firebaseConfig);
}

// Export auth, firestore, and realtime database instances
export const auth = firebase.auth();
export const db = firebase.firestore();
export const rtdb = firebase.database();
