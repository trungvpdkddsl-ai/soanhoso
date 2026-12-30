import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  AlignJustify,
  Check,
  Cloud,
  Copy,
  Download,
  FileText,
  FileUp,
  FolderKanban,
  Landmark,
  Loader2,
  PencilLine,
  Plus,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import type { DocTemplateDef, ProcedureFormData, ProcedureId } from './types/procedure';
import {
  DEFAULT_TEMPLATES,
  EMPTY_FORM_DATA,
  PROCEDURES,
  SAMPLE_FORM_DATA,
  buildBienDongSecondPage,
  buildRealTemplateVars,
  buildUyQuyenSecondPage,
  buildVariableMap,
  getProcedureMeta,
  renderTemplatePlainText,
} from './data/procedureTemplates';
import { FormSidebar } from './components/FormSidebar';
import { TemplateSheet } from './components/TemplateSheet';
import { TemplateEditorModal } from './components/TemplateEditorModal';
import { UploadAnalyzeModal } from './components/UploadAnalyzeModal';
import {
  GoogleDriveSyncModal,
  type DriveSyncStatus,
} from './components/GoogleDriveSyncModal';
import {
  AUTO_SYNC_FILE_NAME,
  DriveAuthError,
  clearCachedAccessToken,
  deleteDriveFile,
  downloadJsonFile,
  ensureAppFolder,
  googleSignIn,
  initAuth,
  listAppFiles,
  logout,
  uploadBinaryFile,
  uploadOrUpdateJsonFile,
  type DossierBackupPayload,
  type DriveFileItem,
} from './lib/googleDrive';
import { toTitleCaseVN } from './utils/vietnamese';

const DATA_STORAGE_KEY = 'hosodatdai_form_v3';
const TEMPLATES_STORAGE_KEY = 'hosodatdai_templates_v13';
const PREV_TEMPLATES_STORAGE_KEY = 'hosodatdai_templates_v12';
const DRIVE_AUTOSYNC_KEY = 'hosodatdai_drive_autosync';

function loadSavedForm(): ProcedureFormData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) return SAMPLE_FORM_DATA;
    const parsed = JSON.parse(raw) as Partial<ProcedureFormData>;
    const normParty = (p: typeof SAMPLE_FORM_DATA.partyA) => ({
      ...p,
      fullName: p.fullName ? toTitleCaseVN(p.fullName) : p.fullName,
      spouseName: p.spouseName ? toTitleCaseVN(p.spouseName) : p.spouseName,
    });
    const nextA = normParty({ ...SAMPLE_FORM_DATA.partyA, ...(parsed.partyA || {}) });
    const nextB = normParty({ ...SAMPLE_FORM_DATA.partyB, ...(parsed.partyB || {}) });
    const nextC = normParty({ ...SAMPLE_FORM_DATA.partyC, ...(parsed.partyC || {}) });
    return {
      ...SAMPLE_FORM_DATA,
      ...parsed,
      partyA: nextA,
      partyB: nextB,
      partyC: nextC,
      parcel: { ...SAMPLE_FORM_DATA.parcel, ...(parsed.parcel || {}) },
      partiesA:
        Array.isArray(parsed.partiesA) && parsed.partiesA.length > 0
          ? parsed.partiesA.map((p) => normParty({ ...SAMPLE_FORM_DATA.partyA, ...p }))
          : [nextA],
      partiesB:
        Array.isArray(parsed.partiesB) && parsed.partiesB.length > 0
          ? parsed.partiesB.map((p) => normParty({ ...SAMPLE_FORM_DATA.partyB, ...p }))
          : [nextB],
      vcInfo: parsed.vcInfo
        ? { ...parsed.vcInfo, fullName: toTitleCaseVN(parsed.vcInfo.fullName || '') }
        : SAMPLE_FORM_DATA.vcInfo,
      poaA: parsed.poaA
        ? { ...parsed.poaA, fullName: toTitleCaseVN(parsed.poaA.fullName || '') }
        : SAMPLE_FORM_DATA.poaA,
      poaB: parsed.poaB
        ? { ...parsed.poaB, fullName: toTitleCaseVN(parsed.poaB.fullName || '') }
        : SAMPLE_FORM_DATA.poaB,
      ocrPeople: Array.isArray(parsed.ocrPeople) ? parsed.ocrPeople : [],
    };
  } catch {
    return SAMPLE_FORM_DATA;
  }
}

function loadSavedTemplates(): DocTemplateDef[] {
  try {
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) {
      // One-time upgrade from v12: sync default signing dates across all declarations & applications
      const prevRaw = localStorage.getItem(PREV_TEMPLATES_STORAGE_KEY);
      if (prevRaw) {
        const prevParsed = JSON.parse(prevRaw) as DocTemplateDef[];
        if (Array.isArray(prevParsed) && prevParsed.length > 0) {
          const refreshIds = new Set([
            'cn-02-bien-dong',
            'cn-03-lptb',
            'cn-04-tncn',
            'cn-06-pnn',
            'tk-02-bien-dong',
            'tk-03-lptb',
            'tk-04-tncn',
            'tk-06-pnn',
            'tk-07-mien-giam',
            'tc-02-bien-dong',
            'tc-03-lptb',
            'tc-04-tncn',
            'tc-06-pnn',
            'tc-07-mien-giam',
          ]);
          const defaultsMap = new Map(DEFAULT_TEMPLATES.map((d) => [d.id, d]));
          const upgraded = prevParsed.map((t) =>
            refreshIds.has(t.id) && defaultsMap.has(t.id) ? defaultsMap.get(t.id)! : t
          );
          const existingIds = new Set(upgraded.map((t) => t.id));
          const missingDefaults = DEFAULT_TEMPLATES.filter((d) => !existingIds.has(d.id));
          return missingDefaults.length > 0 ? [...upgraded, ...missingDefaults] : upgraded;
        }
      }
      return DEFAULT_TEMPLATES;
    }
    const parsed = JSON.parse(raw) as DocTemplateDef[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_TEMPLATES;
    const existingIds = new Set(parsed.map((t) => t.id));
    const missingDefaults = DEFAULT_TEMPLATES.filter((d) => !existingIds.has(d.id));
    return missingDefaults.length > 0 ? [...parsed, ...missingDefaults] : parsed;
  } catch {
    return DEFAULT_TEMPLATES;
  }
}

export function App() {
  const [procedureId, setProcedureId] = useState<ProcedureId>('chuyen-nhuong');
  const [formData, setFormData] = useState<ProcedureFormData>(() => loadSavedForm());
  const [templates, setTemplates] = useState<DocTemplateDef[]>(() => loadSavedTemplates());
  const [activeTemplateId, setActiveTemplateId] = useState<string>('cn-05-uy-quyen');
  const [autoAlign, setAutoAlign] = useState<boolean>(true);

  const [showProcedureModal, setShowProcedureModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editorMode, setEditorMode] = useState<'edit' | 'create' | null>(null);
  const [isExporting, setIsExporting] = useState<'single' | 'bundle' | null>(null);
  const [verifiedChecked, setVerifiedChecked] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  // Google Drive auth & auto-sync state (access token is kept in memory only)
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [isCheckingDriveAuth, setIsCheckingDriveAuth] = useState(true);
  const [isDriveSigningIn, setIsDriveSigningIn] = useState(false);
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [driveAuthNotice, setDriveAuthNotice] = useState<string | null>(null);
  const [driveAutoSync, setDriveAutoSync] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(DRIVE_AUTOSYNC_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [driveFolderId, setDriveFolderId] = useState<string | null>(null);
  const [driveAutoFileId, setDriveAutoFileId] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [isLoadingDriveFiles, setIsLoadingDriveFiles] = useState(false);
  const [driveSyncStatus, setDriveSyncStatus] = useState<DriveSyncStatus>('idle');
  const [driveLastSyncedAt, setDriveLastSyncedAt] = useState<string | null>(null);
  const [driveSyncError, setDriveSyncError] = useState<string | null>(null);
  const [isSavingDocxToDrive, setIsSavingDocxToDrive] = useState(false);
  const lastSyncedSignatureRef = useRef<string | null>(null);

  const procedureMeta = useMemo(() => getProcedureMeta(procedureId), [procedureId]);

  const procedureTemplates = useMemo(
    () => templates.filter((t) => t.procedureId === procedureId),
    [templates, procedureId]
  );

  const activeTemplate = useMemo(
    () => procedureTemplates.find((t) => t.id === activeTemplateId) ?? procedureTemplates[0],
    [procedureTemplates, activeTemplateId]
  );

  const vars = useMemo(
    () => buildVariableMap(formData, procedureId),
    [formData, procedureId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(formData));
    } catch {
      // Ignore quota errors
    }
  }, [formData]);

  useEffect(() => {
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
    } catch {
      // Ignore quota errors
    }
  }, [templates]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const syncDataSignature = useMemo(
    () => JSON.stringify({ procedureId, formData, templates }),
    [procedureId, formData, templates]
  );

  const handleDriveAuthFailure = useCallback((message?: string) => {
    clearCachedAccessToken();
    setDriveToken(null);
    setDriveSyncStatus('error');
    const notice = message || 'Phiên đăng nhập Google Drive đã hết hạn. Vui lòng đăng nhập lại.';
    setDriveSyncError(notice);
    setDriveAuthNotice(notice);
  }, []);

  const loadDriveFolderAndFiles = useCallback(
    async (token: string, existingFolderId?: string | null) => {
      setIsLoadingDriveFiles(true);
      try {
        const folderId = existingFolderId || (await ensureAppFolder(token));
        setDriveFolderId(folderId);
        const list = await listAppFiles(token, folderId);
        setDriveFiles(list);
        const autoItem = list.find((f) => f.name === AUTO_SYNC_FILE_NAME) || null;
        setDriveAutoFileId(autoItem ? autoItem.id : null);
        return { folderId, list, autoFileId: autoItem ? autoItem.id : null };
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleDriveAuthFailure(err.message);
        } else {
          setDriveSyncStatus('error');
          setDriveSyncError(err instanceof Error ? err.message : 'Không tải được danh sách Google Drive.');
        }
        return null;
      } finally {
        setIsLoadingDriveFiles(false);
      }
    },
    [handleDriveAuthFailure]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setDriveUser(signedInUser);
        setDriveToken(accessToken);
        setIsCheckingDriveAuth(false);
      },
      () => {
        setDriveUser(null);
        setDriveToken(null);
        setIsCheckingDriveAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRIVE_AUTOSYNC_KEY, String(driveAutoSync));
    } catch {
      // Ignore quota errors
    }
  }, [driveAutoSync]);

  const buildBackupPayload = useCallback(
    (): DossierBackupPayload => ({
      version: 1,
      updatedAt: new Date().toISOString(),
      procedureId,
      formData,
      templates,
    }),
    [procedureId, formData, templates]
  );

  const performDriveSync = useCallback(
    async (token: string, folderId: string, existingFileId: string | null, silent = false) => {
      setDriveSyncStatus('syncing');
      setDriveSyncError(null);
      try {
        const payload = buildBackupPayload();
        const uploaded = await uploadOrUpdateJsonFile(
          token,
          folderId,
          AUTO_SYNC_FILE_NAME,
          payload,
          existingFileId
        );
        lastSyncedSignatureRef.current = JSON.stringify({ procedureId, formData, templates });
        setDriveAutoFileId(uploaded.id);
        setDriveLastSyncedAt(uploaded.modifiedTime || payload.updatedAt);
        setDriveSyncStatus('synced');
        setDriveFiles((prev) => {
          const rest = prev.filter((f) => f.id !== uploaded.id);
          return [uploaded, ...rest];
        });
        if (!silent) {
          showToast('Đã đồng bộ hồ sơ lên Google Drive');
        }
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleDriveAuthFailure(err.message);
        } else {
          setDriveSyncStatus('error');
          setDriveSyncError(err instanceof Error ? err.message : 'Đồng bộ Google Drive thất bại.');
          if (!silent) {
            showToast(err instanceof Error ? err.message : 'Không thể đồng bộ Google Drive');
          }
        }
      }
    },
    [buildBackupPayload, formData, handleDriveAuthFailure, procedureId, showToast, templates]
  );

  // Debounced automatic sync when signed in and auto-sync is enabled
  useEffect(() => {
    if (!driveToken || !driveFolderId || !driveAutoSync) return;
    if (lastSyncedSignatureRef.current === null) {
      lastSyncedSignatureRef.current = syncDataSignature;
      return;
    }
    if (syncDataSignature === lastSyncedSignatureRef.current) return;

    const timer = window.setTimeout(() => {
      void performDriveSync(driveToken, driveFolderId, driveAutoFileId, true);
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [
    driveAutoFileId,
    driveAutoSync,
    driveFolderId,
    driveToken,
    performDriveSync,
    syncDataSignature,
  ]);

  const handleDriveSignIn = async () => {
    setIsDriveSigningIn(true);
    setDriveAuthNotice(null);
    setDriveSyncError(null);
    try {
      const result = await googleSignIn();
      if (!result) return;
      setDriveUser(result.user);
      setDriveToken(result.accessToken);
      setDriveSyncStatus('idle');
      // Capture current state baseline so signing in never silently overwrites an older cloud backup
      lastSyncedSignatureRef.current = syncDataSignature;
      await loadDriveFolderAndFiles(result.accessToken, null);
      showToast('Đã kết nối Google Drive');
    } catch {
      setDriveAuthNotice(
        'Đăng nhập Google đã bị hủy hoặc trình duyệt chặn cửa sổ bật lên. Vui lòng thử lại.'
      );
    } finally {
      setIsDriveSigningIn(false);
    }
  };

  const handleDriveSignOut = async () => {
    try {
      await logout();
    } finally {
      setDriveUser(null);
      setDriveToken(null);
      setDriveFolderId(null);
      setDriveAutoFileId(null);
      setDriveFiles([]);
      setDriveSyncStatus('idle');
      setDriveLastSyncedAt(null);
      setDriveSyncError(null);
      lastSyncedSignatureRef.current = null;
      showToast('Đã ngắt kết nối Google Drive');
    }
  };

  const handleManualSyncNow = async () => {
    if (!driveToken) return;
    const folderId = driveFolderId || (await ensureAppFolder(driveToken));
    if (!driveFolderId) setDriveFolderId(folderId);
    await performDriveSync(driveToken, folderId, driveAutoFileId, false);
  };

  const handleSaveDriveSnapshot = async () => {
    if (!driveToken) return;
    setDriveSyncStatus('syncing');
    setDriveSyncError(null);
    try {
      const folderId = driveFolderId || (await ensureAppFolder(driveToken));
      if (!driveFolderId) setDriveFolderId(folderId);
      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
        now.getDate()
      ).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(
        now.getMinutes()
      ).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
      const rawName = `${procedureId}_${formData.partyB.fullName || 'ho_so'}_${formData.parcel.parcelNumber || ''}_${stamp}`
        .replace(/[\\/:*?"<>|\s]+/g, '_')
        .replace(/_+/g, '_');
      const uploaded = await uploadOrUpdateJsonFile(
        driveToken,
        folderId,
        `${rawName}.json`,
        buildBackupPayload(),
        null
      );
      setDriveFiles((prev) => [uploaded, ...prev]);
      setDriveLastSyncedAt(uploaded.modifiedTime || new Date().toISOString());
      setDriveSyncStatus('synced');
      showToast('Đã lưu bản sao mới lên Google Drive');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleDriveAuthFailure(err.message);
      } else {
        setDriveSyncStatus('error');
        setDriveSyncError(err instanceof Error ? err.message : 'Không thể lưu bản sao lên Drive.');
      }
    }
  };

  const handleRestoreDriveFile = async (file: DriveFileItem) => {
    if (!driveToken) return;
    try {
      const backup = await downloadJsonFile<Partial<DossierBackupPayload>>(driveToken, file.id);
      if (!backup || (!backup.formData && !backup.templates)) {
        throw new Error('Tệp sao lưu không hợp lệ hoặc bị trống.');
      }
      const nextProcId = backup.procedureId || procedureId;
      const nextForm = backup.formData
        ? {
            ...SAMPLE_FORM_DATA,
            ...backup.formData,
            partyA: { ...SAMPLE_FORM_DATA.partyA, ...(backup.formData.partyA || {}) },
            partyB: { ...SAMPLE_FORM_DATA.partyB, ...(backup.formData.partyB || {}) },
            partyC: { ...SAMPLE_FORM_DATA.partyC, ...(backup.formData.partyC || {}) },
            parcel: { ...SAMPLE_FORM_DATA.parcel, ...(backup.formData.parcel || {}) },
          }
        : formData;
      const nextTemplates =
        Array.isArray(backup.templates) && backup.templates.length > 0
          ? backup.templates
          : templates;

      // Prevent immediate auto-sync overwrite of the exact backup just restored
      lastSyncedSignatureRef.current = JSON.stringify({
        procedureId: nextProcId,
        formData: nextForm,
        templates: nextTemplates,
      });
      setProcedureId(nextProcId);
      setFormData(nextForm);
      setTemplates(nextTemplates);
      const firstTpl = nextTemplates.find((t) => t.procedureId === nextProcId);
      if (firstTpl) setActiveTemplateId(firstTpl.id);
      setVerifiedChecked(false);
      setDriveSyncStatus('synced');
      if (file.modifiedTime) setDriveLastSyncedAt(file.modifiedTime);
      showToast(`Đã khôi phục dữ liệu từ ${file.name}`);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleDriveAuthFailure(err.message);
      } else {
        showToast(err instanceof Error ? err.message : 'Không thể khôi phục tệp sao lưu');
      }
    }
  };

  const handleDeleteDriveFile = async (file: DriveFileItem) => {
    if (!driveToken) return;
    try {
      await deleteDriveFile(driveToken, file.id);
      setDriveFiles((prev) => prev.filter((f) => f.id !== file.id));
      if (file.id === driveAutoFileId) {
        setDriveAutoFileId(null);
      }
      showToast(`Đã xóa ${file.name} khỏi Google Drive`);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleDriveAuthFailure(err.message);
      } else {
        showToast(err instanceof Error ? err.message : 'Không thể xóa tệp trên Drive');
      }
    }
  };

  const switchProcedure = (nextId: ProcedureId) => {
    setProcedureId(nextId);
    setVerifiedChecked(false);
    const first = templates.find((t) => t.procedureId === nextId);
    if (first) setActiveTemplateId(first.id);
    setShowProcedureModal(false);
    showToast(`Đã chuyển sang thủ tục: ${getProcedureMeta(nextId).shortTitle}`);
  };

  const handleSaveTemplate = (saved: DocTemplateDef) => {
    setTemplates((prev) => {
      const exists = prev.some((t) => t.id === saved.id);
      if (exists) {
        return prev.map((t) => (t.id === saved.id ? saved : t));
      }
      return [...prev, saved];
    });
    setActiveTemplateId(saved.id);
    setEditorMode(null);
    showToast('Đã lưu nội dung mẫu văn bản');
  };

  const handleResetTemplate = (templateId: string) => {
    const def = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
    if (!def) return;
    setTemplates((prev) => prev.map((t) => (t.id === templateId ? def : t)));
    setEditorMode(null);
    showToast('Đã khôi phục mẫu gốc');
  };

  const handleDeleteCustomTemplate = (templateId: string) => {
    const remaining = templates.filter((t) => t.id !== templateId);
    setTemplates(remaining);
    const fallback = remaining.find((t) => t.procedureId === procedureId);
    if (fallback) setActiveTemplateId(fallback.id);
    setEditorMode(null);
    showToast('Đã xóa mẫu tùy chỉnh');
  };

  const handleDuplicateTemplate = (source: DocTemplateDef) => {
    const copy: DocTemplateDef = {
      ...source,
      id: `custom-${Date.now()}`,
      shortLabel: `${source.shortLabel} (bản sao)`,
      isCustom: true,
    };
    setTemplates((prev) => [...prev, copy]);
    setProcedureId(source.procedureId);
    setActiveTemplateId(copy.id);
    setShowProcedureModal(false);
    setEditorMode('edit');
    showToast(`Đã nhân bản: ${source.shortLabel}`);
  };

  const handleApplyExtracted = (
    detectedProcId: ProcedureId,
    extracted: Record<string, string>
  ) => {
    setFormData((prev) => {
      const nextA = {
        ...prev.partyA,
        fullName: extracted.aFullName ? toTitleCaseVN(extracted.aFullName) : prev.partyA.fullName,
        birthDate: extracted.aBirthDate || prev.partyA.birthDate,
        idNumber: extracted.aIdNumber || prev.partyA.idNumber,
        issueDate: extracted.aIssueDate || prev.partyA.issueDate,
        issuePlace: extracted.aIssuePlace || prev.partyA.issuePlace,
        address: extracted.aAddress || prev.partyA.address,
      };
      const nextB = {
        ...prev.partyB,
        fullName: extracted.bFullName ? toTitleCaseVN(extracted.bFullName) : prev.partyB.fullName,
        birthDate: extracted.bBirthDate || prev.partyB.birthDate,
        idNumber: extracted.bIdNumber || prev.partyB.idNumber,
        issueDate: extracted.bIssueDate || prev.partyB.issueDate,
        issuePlace: extracted.bIssuePlace || prev.partyB.issuePlace,
        address: extracted.bAddress || prev.partyB.address,
      };
      const restA = prev.partiesA ? prev.partiesA.slice(1) : [];
      const restB = prev.partiesB ? prev.partiesB.slice(1) : [];
      return {
        ...prev,
        docPlace: extracted.docPlace || prev.docPlace,
        noiKy: extracted.docPlace || prev.noiKy,
        receivingAgency: extracted.receivingAgency || prev.receivingAgency,
        transferPrice: extracted.transferPrice
          ? extracted.transferPrice.replace(/[^\d]/g, '')
          : prev.transferPrice,
        relationship: extracted.relationship || prev.relationship,
        deathDate: extracted.deathDate || prev.deathDate,
        deathCertNumber: extracted.deathCertNumber || prev.deathCertNumber,
        partyA: nextA,
        partyB: nextB,
        partiesA: [nextA, ...restA],
        partiesB: [nextB, ...restB],
        partyC: {
          ...prev.partyC,
          fullName: extracted.cFullName ? toTitleCaseVN(extracted.cFullName) : prev.partyC.fullName,
          birthDate: extracted.cBirthDate || prev.partyC.birthDate,
          idNumber: extracted.cIdNumber || prev.partyC.idNumber,
          issueDate: extracted.cIssueDate || prev.partyC.issueDate,
          address: extracted.cAddress || prev.partyC.address,
        },
        parcel: {
          ...prev.parcel,
          parcelNumber: extracted.parcelNumber || prev.parcel.parcelNumber,
          mapSheetNumber: extracted.mapSheetNumber || prev.parcel.mapSheetNumber,
          totalArea: extracted.totalArea || prev.parcel.totalArea,
          residentialArea: extracted.residentialArea || prev.parcel.residentialArea,
          gardenArea: extracted.gardenArea || prev.parcel.gardenArea,
          landPurpose: extracted.landPurpose || prev.parcel.landPurpose,
          landDuration: extracted.landDuration || prev.parcel.landDuration,
          landOrigin: extracted.landOrigin || prev.parcel.landOrigin,
          parcelAddress: extracted.parcelAddress || prev.parcel.parcelAddress,
          certSerial: extracted.certSerial || prev.parcel.certSerial,
          certBookNumber: extracted.certBookNumber || prev.parcel.certBookNumber,
          certIssueDate: extracted.certIssueDate || prev.parcel.certIssueDate,
          certIssuer: extracted.certIssuer || prev.parcel.certIssuer,
        },
      };
    });

    setProcedureId(detectedProcId);
    const first = templates.find((t) => t.procedureId === detectedProcId);
    if (first) setActiveTemplateId(first.id);
    setShowUploadModal(false);
    showToast(`Đã điền dữ liệu từ file tải lên (${getProcedureMeta(detectedProcId).shortTitle})`);
  };

  const buildActiveDocxDocuments = () => {
    const safeParseArr = (raw?: string) => {
      try {
        return JSON.parse(raw || '[]');
      } catch {
        return [];
      }
    };
    const coOwners14aRows = safeParseArr(vars.coOwners14aJson);
    const tncnPartyARows = safeParseArr(vars.tncnPartyAJson);
    const tncnPartyBRows = safeParseArr(vars.tncnPartyBJson);
    const lptbCoOwnersRows = safeParseArr(vars.lptbCoOwnersJson);
    const pnnTaxpayersRows = safeParseArr(vars.pnnTaxpayersJson);

    return [activeTemplate].flatMap((tpl) => {
      const isUyQuyen =
        tpl.id.endsWith('uy-quyen') || /giấy ủy quyền/i.test(tpl.title);
      const isBienDong = tpl.id.endsWith('bien-dong');
      const leftNameTpl =
        tpl.leftSignerName ??
        (isUyQuyen
          ? tpl.procedureId === 'thua-ke'
            ? '{{bSignerNames}}'
            : '{{aSignerNames}}'
          : '');
      const rightNameTpl = tpl.rightSignerName ?? (isUyQuyen ? '{{cSignerName}}' : '');
      const page1 = {
        title: tpl.title,
        subtitle: tpl.subtitle,
        headerMode: tpl.headerMode,
        topFormLabel: tpl.topFormLabel,
        hideDateLine: Boolean(tpl.hideDateLine) || isUyQuyen,
        topDateLine: tpl.topDateLine
          ? renderTemplatePlainText(tpl.topDateLine, vars)
          : undefined,
        signerDateLine: tpl.signerDateLine
          ? renderTemplatePlainText(tpl.signerDateLine, vars)
          : undefined,
        plainSignerNames: tpl.plainSignerNames,
        centerSignerHeading: tpl.centerSignerHeading,
        formCode: tpl.formCode,
        formSubtitle: tpl.formSubtitle,
        tncnPartyARows,
        tncnPartyBRows,
        lptbCoOwnersRows,
        pnnTaxpayersRows,
        recipientLine: tpl.recipientLine
          ? renderTemplatePlainText(tpl.recipientLine, vars)
          : '',
        docPlace: vars.docPlace,
        docDatePhrase: vars.docDatePhrase,
        leftSignerTitle: tpl.leftSignerTitle,
        leftSignerHint: tpl.leftSignerHint,
        leftSignerNote: tpl.leftSignerNote,
        leftSignerName: leftNameTpl ? renderTemplatePlainText(leftNameTpl, vars) : '',
        rightSignerTitle: tpl.rightSignerTitle,
        rightSignerHint: tpl.rightSignerHint,
        rightSignerName: rightNameTpl ? renderTemplatePlainText(rightNameTpl, vars) : '',
        body: renderTemplatePlainText(tpl.body, vars),
      };
      const secondPage =
        tpl.secondPage ??
        (isUyQuyen
          ? buildUyQuyenSecondPage(tpl.procedureId)
          : isBienDong
            ? buildBienDongSecondPage()
            : undefined);
      if (!secondPage) return [page1];
      return [
        page1,
        {
          title: secondPage.title,
          subtitle: secondPage.subtitle || '',
          headerMode: secondPage.headerMode,
          topItalicNote: secondPage.topItalicNote,
          hideDateLine: true,
          signerDateLine: secondPage.signerDateLine
            ? renderTemplatePlainText(secondPage.signerDateLine, vars)
            : undefined,
          centerSignerHeading: secondPage.centerSignerHeading,
          plainSignerNames: secondPage.plainSignerNames,
          coOwners14aRows,
          recipientLine: '',
          docPlace: '',
          docDatePhrase: '',
          leftSignerTitle: secondPage.leftSignerTitle,
          leftSignerHint: secondPage.leftSignerHint || '',
          leftSignerName: secondPage.leftSignerName
            ? renderTemplatePlainText(secondPage.leftSignerName, vars)
            : '',
          rightSignerTitle: secondPage.rightSignerTitle,
          rightSignerHint: secondPage.rightSignerHint || '',
          rightSignerName: secondPage.rightSignerName
            ? renderTemplatePlainText(secondPage.rightSignerName, vars)
            : '',
          body: renderTemplatePlainText(secondPage.body, vars),
        },
      ];
    });
  };

  const handleSaveActiveDocxToDrive = async () => {
    if (!driveToken) return;
    setIsSavingDocxToDrive(true);
    try {
      const folderId = driveFolderId || (await ensureAppFolder(driveToken));
      if (!driveFolderId) setDriveFolderId(folderId);
      const documents = buildActiveDocxDocuments();
      const baseName = `${activeTemplate.shortLabel}_${formData.partyB.fullName || 'ho_so'}`
        .replace(/[\\/:*?"<>|]/g, '-')
        .trim();
      const res = await fetch('/api/documents/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documents, fileName: baseName }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || 'Lỗi tạo file Word');
      }
      const blob = await res.blob();
      const uploaded = await uploadBinaryFile(
        driveToken,
        folderId,
        `${baseName}.docx`,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        blob
      );
      setDriveFiles((prev) => [uploaded, ...prev]);
      showToast(`Đã lưu Word “${activeTemplate.shortLabel}” lên Google Drive`);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleDriveAuthFailure(err.message);
      } else {
        showToast(err instanceof Error ? err.message : 'Không thể lưu file Word lên Drive');
      }
    } finally {
      setIsSavingDocxToDrive(false);
    }
  };

  const exportDocx = async (mode: 'single' | 'bundle') => {
    setIsExporting(mode);
    try {
      if (mode === 'bundle') {
        const realVars = buildRealTemplateVars(formData, procedureId);
        const prefix =
          procedureId === 'tang-cho'
            ? 'Ho_so_tang_cho'
            : procedureId === 'thua-ke'
              ? 'Ho_so_thua_ke'
              : 'Ho_so_chuyen_nhuong';
        const fileName = `${prefix}_${realVars.b_ten || 'ben_B'}_${realVars.thua || ''}`;

        const res = await fetch('/api/documents/export-real-docx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vars: realVars,
            procedureId,
            hasCamKet: Boolean(formData.hasCamKet),
            hasPoa: Boolean(formData.hasPoa),
            fileName,
          }),
        });

        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error || 'Lỗi xuất file Word mẫu gốc');
        }

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName.replace(/[\\/:*?"<>|\s]+/g, '_')}.docx`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast(
          `Đã tải Word mẫu gốc (${procedureMeta.shortTitle})${!verifiedChecked ? ' — nhớ kiểm tra lại bản gốc trước khi in' : ''}`
        );
        return;
      }

      const documents = buildActiveDocxDocuments();
      const fileName = `${activeTemplate.shortLabel}`;
      const res = await fetch('/api/documents/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documents, fileName }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || 'Lỗi xuất file Word');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName.replace(/[\\/:*?"<>|]/g, '-')}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Đã tải Word: ${activeTemplate.shortLabel}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xuất file Word');
    } finally {
      setIsExporting(null);
    }
  };

  const printCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (printCleanupRef.current) {
        printCleanupRef.current();
      }
    };
  }, []);

  const handlePrint = (mode: 'single' | 'bundle') => {
    if (printCleanupRef.current) {
      printCleanupRef.current();
      printCleanupRef.current = null;
    }

    if (mode === 'bundle') {
      document.body.classList.add('print-mode-bundle');
      document.body.classList.remove('print-mode-single');
    } else {
      document.body.classList.add('print-mode-single');
      document.body.classList.remove('print-mode-bundle');
    }

    const cleanup = () => {
      document.body.classList.remove('print-mode-bundle', 'print-mode-single');
      window.removeEventListener('afterprint', cleanup);
      printCleanupRef.current = null;
    };
    window.addEventListener('afterprint', cleanup);
    printCleanupRef.current = cleanup;

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        try {
          window.print();
        } catch {
          cleanup();
          showToast('Trình duyệt không hỗ trợ in trực tiếp — vui lòng tải Word để in.');
          return;
        }
        window.setTimeout(() => {
          if (printCleanupRef.current === cleanup) {
            cleanup();
          }
        }, 60000);
      });
    });
  };

  return (
    <div className="app-print-root min-h-screen flex flex-col bg-[#4D535B]">
      {/* ROW 1: Dark Navy Brand & Action Bar */}
      <header className="no-print bg-[#0B1D36] text-white border-b border-white/10 px-3 sm:px-4 h-[56px] flex items-center justify-between gap-3 sticky top-0 z-30">
        {/* Left: Emblem + Title + Active Procedure Badge */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded bg-[#1E3A5F] border border-white/15 flex items-center justify-center shrink-0">
            <Landmark className="w-4 h-4 text-[#93C5FD]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              <span className="text-[14.5px] font-bold tracking-[0.01em] whitespace-nowrap">
                HỒ SƠ ĐẤT ĐAI
              </span>
              <button
                type="button"
                onClick={() => setShowProcedureModal(true)}
                className="hidden md:inline-flex items-center px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.02em] text-[#FCD34D] bg-[#2D230E] border border-[#854D0E] rounded whitespace-nowrap hover:bg-[#3F3113] transition-colors cursor-pointer"
                title="Bấm để đổi thủ tục"
              >
                {procedureMeta.badgeTitle}
              </button>
            </div>
            <p className="text-[11px] text-white/65 truncate hidden sm:block leading-tight">
              Soạn thảo tự động & tùy biến kho mẫu văn bản trực quan
            </p>
          </div>
        </div>

        {/* Right: Action Buttons matching reference screenshot */}
        <div className="flex items-center gap-1.5 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded hover:bg-[#D1FAE5] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" />
            Đọc file .doc
          </button>

          <button
            type="button"
            onClick={() => setShowProcedureModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-white bg-[#2563EB] rounded hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderKanban className="w-3.5 h-3.5" />
            Kho Thủ Tục
          </button>

          <button
            type="button"
            onClick={() => setEditorMode('create')}
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-white/90 bg-[#1E2F4A] border border-white/15 rounded hover:bg-[#293F63] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm Mẫu Mới
          </button>

          <button
            type="button"
            onClick={() => setShowDriveModal(true)}
            title="Đồng bộ lưu trữ lên Google Drive"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium rounded border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              driveToken && driveSyncStatus === 'error'
                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D] hover:bg-[#FDE68A]'
                : driveToken
                  ? 'bg-[#0F3D2E] text-[#BBF7D0] border-[#16A34A]/60 hover:bg-[#14533D]'
                  : driveSyncStatus === 'error'
                    ? 'bg-[#451A03] text-[#FCD34D] border-[#B45309] hover:bg-[#5C2406]'
                    : 'bg-[#1E2F4A] text-white/90 border-white/20 hover:bg-[#293F63]'
            }`}
          >
            {driveSyncStatus === 'syncing' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : driveSyncStatus === 'error' ? (
              <AlertTriangle className="w-3.5 h-3.5" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span>
              {driveSyncStatus === 'syncing'
                ? 'Đang đồng bộ'
                : driveToken && driveSyncStatus === 'synced'
                  ? 'Drive đã lưu'
                  : driveToken
                    ? 'Drive đã nối'
                    : 'Google Drive'}
            </span>
          </button>

          <div className="hidden lg:block w-px h-5 bg-white/15 mx-0.5" />

          <button
            type="button"
            disabled={isExporting !== null}
            onClick={() => exportDocx('single')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-white bg-[#0284C7] rounded hover:bg-[#0369A1] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting === 'single' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Tải Word Mẫu Này
          </button>

          <button
            type="button"
            disabled={isExporting !== null}
            onClick={() => exportDocx('bundle')}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-white bg-[#4F46E5] rounded hover:bg-[#4338CA] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting === 'bundle' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Tải Word Mẫu Gốc
          </button>

          <button
            type="button"
            onClick={() => handlePrint('single')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-white bg-[#15803D] rounded hover:bg-[#166534] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            In Trang Này
          </button>

          <button
            type="button"
            onClick={() => handlePrint('bundle')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-semibold text-[#111827] bg-[#F59E0B] rounded hover:bg-[#D97706] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            In Trọn Bộ
          </button>
        </div>
      </header>

      {/* ROW 2: Procedure quick pills + Template tabs */}
      <nav className="no-print bg-[#18273E] border-b border-black/25 px-3 sm:px-4 py-1.5 flex items-center gap-2 overflow-x-auto sticky top-[56px] z-20">
        {/* Compact 3-procedure switch */}
        <div className="flex items-center gap-0.5 p-0.5 bg-[#0F1A2C] rounded shrink-0 mr-1">
          {PROCEDURES.map((proc) => (
            <button
              key={proc.id}
              type="button"
              onClick={() => switchProcedure(proc.id)}
              className={`px-2.5 py-1 text-[11.5px] font-semibold rounded whitespace-nowrap transition-colors cursor-pointer ${
                procedureId === proc.id
                  ? 'bg-[#D97706] text-white'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              {proc.shortTitle}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-white/15 shrink-0" />

        {/* Document template tabs for selected procedure */}
        <div className="flex items-center gap-1.5">
          {procedureTemplates.map((tpl) => {
            const active = tpl.id === activeTemplate.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setActiveTemplateId(tpl.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'bg-[#253652] text-white/80 hover:bg-[#314669] hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0 opacity-85" />
                {tpl.shortLabel}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Split Workspace */}
      <div className="app-print-split flex-1 flex flex-col lg:flex-row min-h-0">
        <FormSidebar
          procedure={procedureMeta}
          data={formData}
          verifiedChecked={verifiedChecked}
          onVerifiedChange={setVerifiedChecked}
          onChange={setFormData}
          onFillSample={() => {
            setFormData(SAMPLE_FORM_DATA);
            setVerifiedChecked(false);
            showToast('Đã điền dữ liệu mẫu');
          }}
          onClearAll={() => {
            setFormData(EMPTY_FORM_DATA);
            setVerifiedChecked(false);
            showToast('Đã xóa trắng biểu mẫu');
          }}
          onToast={showToast}
        />

        {/* Right Charcoal A4 Document Canvas */}
        <main className="app-print-main flex-1 min-w-0 flex flex-col bg-[#4D535B]">
          {/* Preview toolbar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#41474F] border-b border-black/20 text-white">
            <div className="flex items-center gap-2 text-[12.5px] min-w-0">
              <span className="text-white/70 shrink-0">Đang xem:</span>
              <span className="font-semibold text-white truncate">
                {activeTemplate.shortLabel}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAutoAlign((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded whitespace-nowrap cursor-pointer transition-colors ${
                  autoAlign
                    ? 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                    : 'bg-[#334155] text-white/85 hover:bg-[#475569]'
                }`}
              >
                <AlignJustify className="w-3.5 h-3.5" />
                {autoAlign ? 'Tự động căn lề thể thức' : 'Bật căn lề thể thức'}
              </button>

              <button
                type="button"
                onClick={() => setEditorMode('edit')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-[#111827] bg-[#F59E0B] rounded hover:bg-[#D97706] whitespace-nowrap cursor-pointer"
              >
                <PencilLine className="w-3.5 h-3.5" />
                Sửa nội dung mẫu này
              </button>
            </div>
          </div>

          {/* Single active A4 sheet preview */}
          <div className="single-preview-wrap flex-1 overflow-y-auto p-4 sm:p-7">
            <TemplateSheet
              template={activeTemplate}
              vars={vars}
              autoAlign={autoAlign}
            />
          </div>

          {/* Hidden container used only when clicking "In Trọn Bộ" */}
          <div className="print-bundle-container">
            {procedureTemplates.map((tpl, idx) => (
              <TemplateSheet
                key={tpl.id}
                template={tpl}
                vars={vars}
                autoAlign={autoAlign}
                pageBreakAfter={idx < procedureTemplates.length - 1}
              />
            ))}
          </div>
        </main>
      </div>

      {/* Modal: Kho Thủ Tục & Chỉnh sửa mẫu có sẵn */}
      {showProcedureModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setShowProcedureModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-white rounded-lg border border-[#CBD5E1] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F2744] text-white shrink-0">
              <h2 className="text-[15px] font-semibold">
                Kho thủ tục & chỉnh sửa mẫu có sẵn
              </h2>
              <button
                type="button"
                onClick={() => setShowProcedureModal(false)}
                className="p-1 text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {PROCEDURES.map((proc) => {
                const procTpls = templates.filter((t) => t.procedureId === proc.id);
                const active = proc.id === procedureId;
                return (
                  <div
                    key={proc.id}
                    className={`rounded-lg border overflow-hidden transition-colors ${
                      active ? 'border-[#2563EB] bg-[#EFF6FF]/40' : 'border-[#DCE2EA] bg-white'
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => switchProcedure(proc.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') switchProcedure(proc.id);
                      }}
                      className="p-3.5 cursor-pointer hover:bg-[#F8FAFC]/80"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-bold text-[#0F172A]">
                          {proc.order}. {proc.shortTitle} quyền sử dụng đất
                        </span>
                        <span className="text-[11.5px] font-medium text-[#1D4ED8] tabular-nums">
                          {procTpls.length} mẫu văn bản
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#475569] leading-[1.45]">
                        {proc.description}
                      </p>
                    </div>

                    {/* Built-in & custom templates list with direct Edit / Duplicate / Reset */}
                    <div className="border-t border-[#E2E8F0] bg-white divide-y divide-[#F1F5F9]">
                      {procTpls.map((tpl) => {
                        const def = DEFAULT_TEMPLATES.find((d) => d.id === tpl.id);
                        const isModified =
                          Boolean(def) &&
                          (def?.body !== tpl.body ||
                            def?.title !== tpl.title ||
                            def?.shortLabel !== tpl.shortLabel);
                        return (
                          <div
                            key={tpl.id}
                            className="flex items-center justify-between gap-2 px-3.5 py-2 hover:bg-[#F8FAFC]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                              <span className="text-[12.5px] font-medium text-[#1E293B] truncate">
                                {tpl.shortLabel}
                              </span>
                              {tpl.isCustom && (
                                <span className="text-[10.5px] text-[#7C3AED] font-medium shrink-0">
                                  (Tùy chỉnh)
                                </span>
                              )}
                              {isModified && (
                                <span className="text-[10.5px] text-[#D97706] font-medium shrink-0">
                                  (Đã sửa)
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setProcedureId(proc.id);
                                  setActiveTemplateId(tpl.id);
                                  setShowProcedureModal(false);
                                  setEditorMode('edit');
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] rounded hover:bg-[#FDE68A] cursor-pointer"
                              >
                                <PencilLine className="w-3 h-3" />
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateTemplate(tpl)}
                                title="Nhân bản thành mẫu mới để chỉnh sửa riêng"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded hover:bg-[#DBEAFE] cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                Nhân bản
                              </button>
                              {isModified && (
                                <button
                                  type="button"
                                  onClick={() => handleResetTemplate(tpl.id)}
                                  title="Khôi phục mẫu gốc mặc định"
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#475569] border border-[#CBD5E1] rounded hover:bg-[#F1F5F9] cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  Gốc
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap justify-between items-center gap-2 shrink-0">
              <span className="text-[12px] text-[#64748B]">
                Dữ liệu nhập bên trái được giữ nguyên khi chuyển thủ tục hoặc chỉnh sửa mẫu.
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowProcedureModal(false);
                  setEditorMode('create');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[12.5px] font-semibold text-white bg-[#1D4ED8] rounded hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm mẫu mới
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Visual Split-Pane A4 Editor */}
      {editorMode && (
        <TemplateEditorModal
          key={`${editorMode}-${editorMode === 'edit' ? activeTemplate.id : procedureId}`}
          mode={editorMode}
          procedureId={procedureId}
          template={editorMode === 'edit' ? activeTemplate : undefined}
          allProcedureTemplates={procedureTemplates}
          vars={vars}
          autoAlign={autoAlign}
          onSwitchTemplate={(tpl) => setActiveTemplateId(tpl.id)}
          onSave={handleSaveTemplate}
          onResetDefault={handleResetTemplate}
          onDeleteCustom={handleDeleteCustomTemplate}
          onClose={() => setEditorMode(null)}
        />
      )}

      {/* Modal: Upload .doc/.docx & AI analyze */}
      {showUploadModal && (
        <UploadAnalyzeModal
          onApplyExtracted={handleApplyExtracted}
          onClose={() => setShowUploadModal(false)}
        />
      )}

      {/* Modal: Google Drive Sync */}
      {showDriveModal && (
        <GoogleDriveSyncModal
          user={driveUser}
          token={driveToken}
          isCheckingAuth={isCheckingDriveAuth}
          isSigningIn={isDriveSigningIn}
          authNotice={driveAuthNotice}
          autoSyncEnabled={driveAutoSync}
          syncStatus={driveSyncStatus}
          lastSyncedAt={driveLastSyncedAt}
          syncError={driveSyncError}
          files={driveFiles}
          isLoadingFiles={isLoadingDriveFiles}
          hasRemoteAutoSync={Boolean(driveAutoFileId)}
          isSavingDocx={isSavingDocxToDrive}
          activeDocLabel={activeTemplate.shortLabel}
          onSignIn={handleDriveSignIn}
          onSignOut={handleDriveSignOut}
          onToggleAutoSync={(enabled) => {
            setDriveAutoSync(enabled);
            showToast(enabled ? 'Đã bật tự động đồng bộ Google Drive' : 'Đã tắt tự động đồng bộ');
          }}
          onSyncNow={handleManualSyncNow}
          onSaveSnapshot={handleSaveDriveSnapshot}
          onSaveActiveDocx={handleSaveActiveDocxToDrive}
          onRefreshFiles={async () => {
            if (!driveToken) return;
            await loadDriveFolderAndFiles(driveToken, driveFolderId);
          }}
          onRestoreFile={handleRestoreDriveFile}
          onDeleteFile={handleDeleteDriveFile}
          onClose={() => setShowDriveModal(false)}
        />
      )}

      {/* Toast notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-md bg-[#0F172A] text-white px-4 py-2.5 text-[12.5px] shadow-lg">
          <Check className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
