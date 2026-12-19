import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAnalytics,
  isSupported,
  logEvent,
  type Analytics,
} from "firebase/analytics";

export type FirebaseClientConfig = {
  enabled: boolean;
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  appId?: string;
  measurementId?: string;
  messagingSenderId?: string;
};

function firebaseOptions(config: FirebaseClientConfig) {
  return {
    apiKey: config.apiKey,
    authDomain: config.authDomain || undefined,
    projectId: config.projectId,
    appId: config.appId,
    measurementId: config.measurementId,
    messagingSenderId: config.messagingSenderId || undefined,
  };
}

export async function ensureFirebaseAnalytics(
  config: FirebaseClientConfig,
  instanceName: string,
): Promise<{ app: FirebaseApp; analytics: Analytics } | null> {
  if (typeof window === "undefined" || !config.enabled) return null;
  if (!(await isSupported())) return null;

  const app =
    getApps().find((a) => a.name === instanceName) ??
    initializeApp(firebaseOptions(config), instanceName);

  const analytics = getAnalytics(app);
  return { app, analytics };
}

export function trackPageView(
  analytics: Analytics,
  pagePath: string,
  pageTitle?: string,
) {
  logEvent(analytics, "page_view", {
    page_path: pagePath,
    page_title: pageTitle || document.title,
  });
}