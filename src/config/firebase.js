import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { firebaseConfig, hasFirebaseConfig } from './firebaseOptions';

let app = null;
let auth = null;
let googleProvider = null;

if (hasFirebaseConfig) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, auth, googleProvider, hasFirebaseConfig };
