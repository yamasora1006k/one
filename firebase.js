import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-storage.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBlKaISJVJ1SwVzhoen_ksds5ljxoCnatE",
  authDomain: "omoide-7c6bc.firebaseapp.com",
  projectId: "omoide-7c6bc",
  storageBucket: "omoide-7c6bc.firebasestorage.app",
  messagingSenderId: "445923665138",
  appId: "1:445923665138:web:422ae3c0f0410dadfe1c6b",
  measurementId: "G-ZKRE4T4L88",
};

const app = initializeApp(firebaseConfig);
const storage = getStorage(app);
const db = getFirestore(app);

export { app, storage, db };
