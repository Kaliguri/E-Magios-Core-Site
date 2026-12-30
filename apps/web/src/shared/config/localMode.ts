/**
 * Local mode: the site runs on the bundled JSON from public/data and sends no
 * telemetry. Set VITE_DATA_SOURCE=firestore to go back to the hosted backend.
 */
export const LOCAL_MODE = import.meta.env.VITE_DATA_SOURCE !== 'firestore';
