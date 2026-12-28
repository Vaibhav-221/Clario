import type { FirebaseOptions } from "firebase/app";

const firebaseEnvironment = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function getFirebaseConfig(): FirebaseOptions {
  const { apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId } =
    firebaseEnvironment;
  const missingVariables = Object.entries(firebaseEnvironment)
    .filter(([, value]) => !value)
    .map(([key]) => `NEXT_PUBLIC_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`);

  if (
    !apiKey ||
    !authDomain ||
    !projectId ||
    !storageBucket ||
    !messagingSenderId ||
    !appId
  ) {
    throw new Error(
      `Firebase is not configured. Add ${missingVariables.join(", ")} to .env.local and restart the development server.`,
    );
  }

  return { apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId };
}
