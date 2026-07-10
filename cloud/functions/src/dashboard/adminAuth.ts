import * as admin from 'firebase-admin';

export async function verifyDispatcherAuth(idToken: string): Promise<{ uid: string; role: string } | null> {
  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    const role = decoded.role || 'viewer';
    return { uid: decoded.uid, role };
  } catch (error) {
    return null;
  }
}
