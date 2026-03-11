import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAearVK_5bHwY4SIXd28DXZR3Q424FSPig",
  authDomain: "aashia-clinic.firebaseapp.com",
  projectId: "aashia-clinic",
  storageBucket: "aashia-clinic.firebasestorage.app",
  messagingSenderId: "579901197899",
  appId: "1:579901197899:web:be78e72b259a030e25c7ce"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export default app;
