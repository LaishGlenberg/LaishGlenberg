// Firebase web config for the `glenbergtech` project. The keys are public by
// design (they ship in the bundle); Firestore security rules are what protect
// the data. Only the bump counter uses Firebase today, so analytics is not
// initialised here — it would add a download for a page that never reads it.
import { getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBTOjmbvUY0n2JAzfA6PYtc-DuxsPqykRM",
  authDomain: "glenbergtech.firebaseapp.com",
  projectId: "glenbergtech",
  storageBucket: "glenbergtech.firebasestorage.app",
  messagingSenderId: "421087602497",
  appId: "1:421087602497:web:73854f86cb81a7325523c0",
  measurementId: "G-HT43T2R7EX",
};

// Vite's HMR re-runs modules; reuse the app rather than initialising twice.
const app = getApps()[0] ?? initializeApp(firebaseConfig);

export const db = getFirestore(app);
