import { useCallback, useEffect, useState } from 'react';
import {
  Timestamp,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  ControlPanelConfig,
  MAX_EVENT_NOTICE_LENGTH,
} from '../types/seating';
import {
  constantTimeEqual,
  derivePasswordHashHex,
  generateSaltHex,
} from '../utils/passwordCrypto';

const CONFIG_COLLECTION = 'appConfig';
const CONFIG_DOC_ID = 'controlPanel';
const LOCAL_CONTROL_STORAGE_KEY = 'plano_gala_control_panel_v2';
const MIN_PASSWORD_LENGTH = 6;

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return Date.now();
}

function loadLocalControlConfig(): ControlPanelConfig | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_CONTROL_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<ControlPanelConfig>;
    if (
      typeof data.passwordHash === 'string' &&
      typeof data.passwordSalt === 'string'
    ) {
      return {
        passwordHash: data.passwordHash,
        passwordSalt: data.passwordSalt,
        reservationsLocked: Boolean(data.reservationsLocked),
        editRequiresAdmin:
          typeof data.editRequiresAdmin === 'boolean'
            ? data.editRequiresAdmin
            : true,
        eventNotice:
          typeof data.eventNotice === 'string' ? data.eventNotice : '',
        updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveLocalControlConfig(cfg: ControlPanelConfig): void {
  try {
    window.localStorage.setItem(LOCAL_CONTROL_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage write errors
  }
}

export function useControlPanel(onNotify: (text: string) => void) {
  const [config, setConfig] = useState<ControlPanelConfig | null>(() =>
    loadLocalControlConfig()
  );
  const [configLoading, setConfigLoading] = useState(true);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [useLocalFallback, setUseLocalFallback] = useState(false);

  useEffect(() => {
    setConfigLoading(true);
    const ref = doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID);
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          const localCfg = loadLocalControlConfig();
          setConfig(localCfg);
          setConfigLoading(false);
          return;
        }
        const data = snap.data();
        if (
          typeof data.passwordHash === 'string' &&
          typeof data.passwordSalt === 'string'
        ) {
          const nextCfg: ControlPanelConfig = {
            passwordHash: data.passwordHash,
            passwordSalt: data.passwordSalt,
            reservationsLocked: Boolean(data.reservationsLocked),
            editRequiresAdmin:
              typeof data.editRequiresAdmin === 'boolean'
                ? data.editRequiresAdmin
                : true,
            eventNotice:
              typeof data.eventNotice === 'string' ? data.eventNotice : '',
            updatedAt: toMillis(data.updatedAt),
          };
          setConfig(nextCfg);
          saveLocalControlConfig(nextCfg);
        } else {
          setConfig(loadLocalControlConfig());
        }
        setConfigLoading(false);
      },
      () => {
        // Fallback silencioso a almacenamiento local si Firestore no está disponible
        setUseLocalFallback(true);
        setConfig(loadLocalControlConfig());
        setConfigLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const setupPassword = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string }> => {
      if (password.length < MIN_PASSWORD_LENGTH) {
        return {
          ok: false,
          error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
        };
      }
      if (config) {
        return {
          ok: false,
          error: 'El Panel de Control ya tiene una contraseña configurada.',
        };
      }

      setSavingConfig(true);
      try {
        const passwordSalt = generateSaltHex();
        const passwordHash = await derivePasswordHashHex(password, passwordSalt);
        const nextCfg: ControlPanelConfig = {
          passwordHash,
          passwordSalt,
          reservationsLocked: false,
          editRequiresAdmin: true,
          eventNotice: '',
          updatedAt: Date.now(),
        };

        if (!useLocalFallback) {
          try {
            await setDoc(doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID), {
              passwordHash,
              passwordSalt,
              reservationsLocked: false,
              editRequiresAdmin: true,
              eventNotice: '',
              updatedAt: serverTimestamp(),
            });
          } catch {
            setUseLocalFallback(true);
          }
        }

        saveLocalControlConfig(nextCfg);
        setConfig(nextCfg);
        setIsAdminUnlocked(true);
        onNotify('Contraseña del Panel de Control configurada correctamente');
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'No se pudo guardar la contraseña. Intenta de nuevo.',
        };
      } finally {
        setSavingConfig(false);
      }
    },
    [config, onNotify, useLocalFallback]
  );

  const unlockWithPassword = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!config) {
        return {
          ok: false,
          error: 'Aún no hay una contraseña configurada.',
        };
      }
      if (!password) {
        return { ok: false, error: 'Ingresa la contraseña de administrador.' };
      }
      try {
        const candidateHash = await derivePasswordHashHex(
          password,
          config.passwordSalt
        );
        if (constantTimeEqual(candidateHash, config.passwordHash)) {
          setIsAdminUnlocked(true);
          onNotify('Panel de Control desbloqueado');
          return { ok: true };
        }
        return { ok: false, error: 'Contraseña incorrecta.' };
      } catch {
        return {
          ok: false,
          error: 'No se pudo verificar la contraseña en este navegador.',
        };
      }
    },
    [config, onNotify]
  );

  const lockPanel = useCallback(() => {
    setIsAdminUnlocked(false);
    onNotify('Panel de Control bloqueado');
  }, [onNotify]);

  const updateSettings = useCallback(
    async (next: {
      reservationsLocked: boolean;
      editRequiresAdmin: boolean;
      eventNotice: string;
    }): Promise<boolean> => {
      if (!isAdminUnlocked || !config) return false;
      const cleanNotice = next.eventNotice
        .trim()
        .slice(0, MAX_EVENT_NOTICE_LENGTH);

      setSavingConfig(true);
      try {
        const updated: ControlPanelConfig = {
          ...config,
          reservationsLocked: Boolean(next.reservationsLocked),
          editRequiresAdmin: Boolean(next.editRequiresAdmin),
          eventNotice: cleanNotice,
          updatedAt: Date.now(),
        };

        if (!useLocalFallback) {
          try {
            await updateDoc(doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID), {
              reservationsLocked: updated.reservationsLocked,
              editRequiresAdmin: updated.editRequiresAdmin,
              eventNotice: updated.eventNotice,
              updatedAt: serverTimestamp(),
            });
          } catch {
            setUseLocalFallback(true);
          }
        }

        saveLocalControlConfig(updated);
        setConfig(updated);
        onNotify('Configuración del evento actualizada');
        return true;
      } finally {
        setSavingConfig(false);
      }
    },
    [config, isAdminUnlocked, onNotify, useLocalFallback]
  );

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdminUnlocked || !config) {
        return { ok: false, error: 'Desbloquea el Panel de Control primero.' };
      }
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return {
          ok: false,
          error: `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
        };
      }

      setSavingConfig(true);
      try {
        const currentHash = await derivePasswordHashHex(
          currentPassword,
          config.passwordSalt
        );
        if (!constantTimeEqual(currentHash, config.passwordHash)) {
          return { ok: false, error: 'La contraseña actual no coincide.' };
        }

        const nextSalt = generateSaltHex();
        const nextHash = await derivePasswordHashHex(newPassword, nextSalt);
        const updated: ControlPanelConfig = {
          ...config,
          passwordHash: nextHash,
          passwordSalt: nextSalt,
          updatedAt: Date.now(),
        };

        if (!useLocalFallback) {
          try {
            await updateDoc(doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID), {
              passwordHash: nextHash,
              passwordSalt: nextSalt,
              updatedAt: serverTimestamp(),
            });
          } catch {
            setUseLocalFallback(true);
          }
        }

        saveLocalControlConfig(updated);
        setConfig(updated);
        onNotify('Contraseña del Panel de Control actualizada');
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: 'No se pudo actualizar la contraseña. Intenta de nuevo.',
        };
      } finally {
        setSavingConfig(false);
      }
    },
    [config, isAdminUnlocked, onNotify, useLocalFallback]
  );

  const reservationsLocked = config?.reservationsLocked ?? false;
  const editRequiresAdmin = config?.editRequiresAdmin ?? false;
  const eventNotice = config?.eventNotice ?? '';

  return {
    config,
    configLoading,
    isConfigured: Boolean(config),
    isAdminUnlocked,
    savingConfig,
    reservationsLocked,
    editRequiresAdmin,
    eventNotice,
    setupPassword,
    unlockWithPassword,
    lockPanel,
    updateSettings,
    changePassword,
  };
}
