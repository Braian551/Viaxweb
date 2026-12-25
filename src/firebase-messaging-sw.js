import { initializeApp } from 'firebase/app';
import { getMessaging } from 'firebase/messaging/sw';
import { firebaseConfig, hasFirebaseConfig } from './config/firebaseOptions';

// FCM muestra en segundo plano los mensajes que incluyen notification.
if (hasFirebaseConfig) getMessaging(initializeApp(firebaseConfig));
