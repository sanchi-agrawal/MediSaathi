// The prescription currently being reviewed.
//
// The server keeps it only in memory, for at most 30 minutes after the
// account's workspace was created, and loses it on restart. We remember its
// id on the phone so we can tell "the server forgot it" (ask to re-upload)
// apart from ordinary errors.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { ApiError } from '@/api/errors';
import * as api from '@/api/prescriptions';
import type { InstructionSnapshot, MedicineRecord, MedicineSnapshot } from '@/api/prescriptions';
import { getPlannerPrefill, linkDirection, type PlannerPrefill } from '@/api/scheduling';
import { prepareImage } from '@/lib/image';
import { useAuth } from './auth';

export const WORKSPACE_TTL_MS = 30 * 60 * 1000;

/** The website's "Choose extraction sections". */
export interface Scopes {
  medicines: boolean;
  instructions: boolean;
}
const ALL: Scopes = { medicines: true, instructions: true };

export type ScanStep = 'preparing' | 'uploading' | 'reading_medicines' | 'reading_directions';

interface ActiveRx {
  analysisId: string;
  uploadedAt: number;
  imageUri: string | null;
}

interface PrescriptionState {
  active: ActiveRx | null;
  medicines: MedicineSnapshot | null;
  instructions: InstructionSnapshot | null;
  /** What the server can pre-fill for the planner from linked, confirmed directions. */
  prefill: PlannerPrefill | null;
  /** The server no longer has the prescription we expected. */
  expired: boolean;
  restoring: boolean;
  scan: (image: { uri: string; width: number; height: number }, onStep: (step: ScanStep) => void, scopes?: Scopes) => Promise<void>;
  retryReading: (scopes?: Scopes, onStep?: (step: ScanStep) => void) => Promise<void>;
  /** links[i]: the instruction_id the user chose for medicine i, or null. Resolves to the number of links that failed. */
  saveAndConfirm: (records: MedicineRecord[], links: (string | null)[]) => Promise<number>;
  verify: () => Promise<void>;
  clear: () => void;
}

const Ctx = createContext<PrescriptionState | null>(null);
const storageKey = (userId: string) => `medisaathi.activeRx.v1:${userId}`;
// Errors that may mean the server dropped (or replaced) our prescription.
const MAYBE_GONE = new Set(['stale_result', 'not_found', 'no_current_prescription']);

/** The planner pre-fill for this prescription, or null if unavailable. Never throws. */
async function loadPrefill(analysisId: string): Promise<PlannerPrefill | null> {
  try {
    const p = await getPlannerPrefill();
    return p.analysis_id === analysisId ? p : null;
  } catch {
    return null;
  }
}

function needsReading(status: api.Status) {
  return status === 'not_requested' || status === 'failed';
}

/** Remounts per account, so each account starts with fresh state. */
export function PrescriptionProvider({ children }: { children: ReactNode }) {
  const { accountKey, session } = useAuth();
  return (
    <AccountPrescriptionProvider key={accountKey ?? 'signed-out'} userId={accountKey} online={session === 'active'}>
      {children}
    </AccountPrescriptionProvider>
  );
}

function AccountPrescriptionProvider({
  userId,
  online,
  children,
}: {
  userId: string | null;
  /** Server session usable. Without it we only read what is saved on the phone. */
  online: boolean;
  children: ReactNode;
}) {
  const [active, setActive] = useState<ActiveRx | null>(null);
  const [medicines, setMedicines] = useState<MedicineSnapshot | null>(null);
  const [instructions, setInstructions] = useState<InstructionSnapshot | null>(null);
  const [prefill, setPrefill] = useState<PlannerPrefill | null>(null);
  const [expired, setExpired] = useState(false);
  const [restoring, setRestoring] = useState(false);
  // Mirrors `active` for async callbacks; updated wherever `active` is set.
  const activeRef = useRef<ActiveRx | null>(null);

  const remember = useCallback(
    (next: ActiveRx | null) => {
      setActive(next);
      activeRef.current = next;
      if (!userId) return;
      const key = storageKey(userId);
      (next ? AsyncStorage.setItem(key, JSON.stringify(next)) : AsyncStorage.removeItem(key)).catch(() => {});
    },
    [userId],
  );

  const forget = useCallback(
    (markExpired: boolean) => {
      remember(null);
      setMedicines(null);
      setInstructions(null);
      setPrefill(null);
      setExpired(markExpired);
    },
    [remember],
  );

  /** Ask the server whether our prescription still exists; update or mark expired. */
  const check = useCallback(
    async (expected: ActiveRx): Promise<boolean> => {
      const current = await api.getCurrentPrescription();
      if (!current || current.analysis_id !== expected.analysisId) {
        forget(true);
        return false;
      }
      setMedicines(current);
      setInstructions(await api.getInstructions(current.analysis_id));
      setPrefill(current.confirmed ? await loadPrefill(current.analysis_id) : null);
      return true;
    },
    [forget],
  );

  /** Runs a server step; turns "prescription gone" into a clear workspace_expired error. */
  const guarded = useCallback(
    async <T,>(step: () => Promise<T>): Promise<T> => {
      try {
        return await step();
      } catch (error) {
        const expected = activeRef.current;
        if (expected && error instanceof ApiError && MAYBE_GONE.has(error.category)) {
          const stillThere = await check(expected).catch(() => true);
          if (!stillThere) throw new ApiError('workspace_expired', 'Prescription expired on the server.');
          throw new ApiError(error.category, 'The prescription was updated. Please check it again.', error.status);
        }
        throw error;
      }
    },
    [check],
  );

  // Read the saved prescription id from the phone (no server needed).
  const [savedLoaded, setSavedLoaded] = useState(false);
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    AsyncStorage.getItem(storageKey(userId))
      .catch(() => null)
      .then((raw) => {
        if (cancelled) return;
        let saved: ActiveRx | null = null;
        try {
          saved = raw ? (JSON.parse(raw) as ActiveRx) : null;
        } catch {
          // Unreadable: nothing to restore.
        }
        if (saved?.analysisId) {
          setActive(saved);
          activeRef.current = saved;
        }
        setSavedLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Once the server session is usable, check that the prescription still exists.
  useEffect(() => {
    const expected = activeRef.current;
    if (!online || !savedLoaded || !expected) return;
    let cancelled = false;
    // Deferred so no state is set synchronously inside the effect.
    const timer = setTimeout(() => {
      setRestoring(true);
      check(expected)
        .catch(() => {
          // Unreachable: keep the saved id; the next action checks again.
        })
        .finally(() => !cancelled && setRestoring(false));
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [online, savedLoaded, check]);

  // Coming back to the app after a while: is the prescription still there?
  const onlineRef = useRef(online);
  useEffect(() => {
    onlineRef.current = online;
  }, [online]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const expected = activeRef.current;
      if (state === 'active' && expected && onlineRef.current) check(expected).catch(() => {});
    });
    return () => sub.remove();
  }, [check]);

  const readSections = useCallback(
    async (start: MedicineSnapshot, onStep?: (step: ScanStep) => void, scopes: Scopes = ALL) => {
      let meds = start;
      if (scopes.medicines && needsReading(meds.status)) {
        onStep?.('reading_medicines');
        meds = await guarded(() => api.analyzeMedicines(meds));
        setMedicines(meds);
      }
      if (!scopes.instructions) return;
      let directions = await guarded(() => api.getInstructions(meds.analysis_id));
      if (needsReading(directions.status)) {
        onStep?.('reading_directions');
        directions = await guarded(() => api.analyzeInstructions(directions));
      }
      setInstructions(directions);
    },
    [guarded],
  );

  const scan = useCallback<PrescriptionState['scan']>(
    async (image, onStep, scopes = ALL) => {
      onStep('preparing');
      const prepared = await prepareImage(image);
      onStep('uploading');
      const uploaded = await api.uploadPrescription(prepared.bytes, prepared.mime, prepared.filename);
      setExpired(false);
      setMedicines(uploaded);
      setInstructions(null);
      setPrefill(null);
      remember({ analysisId: uploaded.analysis_id, uploadedAt: Date.now(), imageUri: prepared.uri });
      await readSections(uploaded, onStep, scopes);
    },
    [readSections, remember],
  );

  const retryReading = useCallback<PrescriptionState['retryReading']>(
    async (scopes = ALL, onStep) => {
      if (medicines) await readSections(medicines, onStep, scopes);
    },
    [medicines, readSections],
  );

  const saveAndConfirm = useCallback(
    async (records: MedicineRecord[], links: (string | null)[]) => {
      if (!medicines) return 0;
      // Saving the review (even unchanged) is what the server calls "reviewed".
      let meds = await guarded(() => api.saveMedicineReview(medicines, records));
      let directions = instructions;
      if (directions?.status === 'succeeded' && directions.payload) {
        const payload = directions.payload;
        const current = directions;
        directions = await guarded(() => api.saveInstructionsReview(current, payload));
      }
      meds = await guarded(() => api.confirmMedicines(meds));
      if (directions?.reviewed) {
        const reviewed = directions;
        try {
          directions = await guarded(() => api.confirmInstructions(reviewed));
        } catch (error) {
          setMedicines(meds); // the medicines themselves are confirmed
          setInstructions(reviewed);
          throw error;
        }
      }
      // Links need both sides confirmed. A failed link leaves that medicine
      // without pre-filled dose/duration; it never blocks the confirmation.
      let failed = 0;
      if (meds.confirmed && directions?.confirmed) {
        for (const [index, id] of links.entries()) {
          if (!id) continue;
          try {
            await linkDirection(meds.analysis_id, index, id);
          } catch {
            failed += 1;
          }
        }
      }
      const nextPrefill = meds.confirmed ? await loadPrefill(meds.analysis_id) : null;
      // Set together (one render) so the review screen re-mounts with the links already known.
      setMedicines(meds);
      setInstructions(directions);
      setPrefill(nextPrefill);
      return failed;
    },
    [medicines, instructions, guarded],
  );

  const verify = useCallback(async () => {
    const expected = activeRef.current;
    if (expected) await check(expected);
  }, [check]);

  const clear = useCallback(() => forget(false), [forget]);

  return (
    <Ctx.Provider
      value={{ active, medicines, instructions, prefill, expired, restoring, scan, retryReading, saveAndConfirm, verify, clear }}>
      {children}
    </Ctx.Provider>
  );
}

export function usePrescription() {
  const value = useContext(Ctx);
  if (!value) throw new Error('usePrescription must be used inside PrescriptionProvider');
  return value;
}
