import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { DocTemplateDef, ProcedureFormData, ProcedureId } from '../types/procedure';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];
export const DRIVE_FOLDER_NAME = 'Hồ Sơ Đất Đai';
export const AUTO_SYNC_FILE_NAME = 'hosodatdai_auto_sync.json';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

// Keep access token strictly in memory — never persist to localStorage/sessionStorage.
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export class DriveAuthError extends Error {
  constructor(message = 'Phiên đăng nhập Google Drive đã hết hạn. Vui lòng đăng nhập lại.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
}

export interface DossierBackupPayload {
  version: number;
  updatedAt: string;
  procedureId: ProcedureId;
  formData: ProcedureFormData;
  templates: DocTemplateDef[];
}

export function initAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
}

export async function googleSignIn(): Promise<{ user: User; accessToken: string } | null> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Không lấy được quyền truy cập từ Google.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedAccessToken(): void {
  cachedAccessToken = null;
}

export async function logout(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

async function driveFetch(url: string, token: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new DriveAuthError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let message = `Lỗi Google Drive (${res.status})`;
    try {
      const parsed = JSON.parse(errText) as { error?: { message?: string } };
      if (parsed?.error?.message) {
        message = parsed.error.message;
      }
    } catch {
      // Keep default Vietnamese status message
    }
    throw new Error(message);
  }
  return res;
}

function escapeDriveQuery(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function ensureAppFolder(token: string): Promise<string> {
  const q = encodeURIComponent(
    `name = '${escapeDriveQuery(DRIVE_FOLDER_NAME)}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=5`,
    token
  );
  const searchData = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await driveFetch('https://www.googleapis.com/drive/v3/files?fields=id,name', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function listAppFiles(token: string, folderId: string): Promise<DriveFileItem[]> {
  const q = encodeURIComponent(`'${escapeDriveQuery(folderId)}' in parents and trashed = false`);
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name,mimeType,modifiedTime,size)&pageSize=50`,
    token
  );
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return Array.isArray(data.files) ? data.files : [];
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  content: Blob | string,
  contentType: string
): { body: Blob; boundary: string } {
  const boundary = `-------hosodatdai_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const metaPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${contentType}\r\n\r\n`;
  const closing = `\r\n--${boundary}--`;
  return {
    body: new Blob([metaPart, content, closing], { type: `multipart/related; boundary=${boundary}` }),
    boundary,
  };
}

export async function uploadOrUpdateJsonFile(
  token: string,
  folderId: string,
  fileName: string,
  payload: DossierBackupPayload,
  existingFileId?: string | null
): Promise<DriveFileItem> {
  const metadata: Record<string, unknown> = existingFileId
    ? { name: fileName }
    : { name: fileName, parents: [folderId], mimeType: 'application/json' };

  const { body, boundary } = buildMultipartBody(
    metadata,
    JSON.stringify(payload, null, 2),
    'application/json; charset=UTF-8'
  );

  const url = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size`;

  const res = await driveFetch(url, token, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });

  return (await res.json()) as DriveFileItem;
}

export async function uploadBinaryFile(
  token: string,
  folderId: string,
  fileName: string,
  mimeType: string,
  blob: Blob
): Promise<DriveFileItem> {
  const metadata = { name: fileName, parents: [folderId], mimeType };
  const { body, boundary } = buildMultipartBody(metadata, blob, mimeType);
  const res = await driveFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,size',
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    }
  );
  return (await res.json()) as DriveFileItem;
}

export async function downloadJsonFile<T>(token: string, fileId: string): Promise<T> {
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    token
  );
  return (await res.json()) as T;
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, token, {
    method: 'DELETE',
  });
}

export function formatDriveFileSize(sizeStr?: string): string {
  const bytes = Number(sizeStr || 0);
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDriveDateTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
