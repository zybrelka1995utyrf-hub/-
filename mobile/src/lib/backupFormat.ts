/** Формат резервной копии. Чистый модуль — его проверяют тесты. */
export const PREFIX = 'sozvezdie.';
export const SETTINGS_KEY = 'sozvezdie.settings.v1';
export const SPACES_KEY = 'sozvezdie.spaces.v1';

export interface Backup {
  app: 'sozvezdie';
  version: 1;
  createdAt: string;
  items: Record<string, string>;
  /** Фото планов: id помещения → base64 JPEG */
  plans: Record<string, string>;
}

export interface BackupSummary {
  profiles: number;
  pairs: number;
  spaces: number;
  plans: number;
  createdAt: string;
}

const count = (raw: string | undefined) => {
  try {
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.length : 0;
  } catch {
    return 0;
  }
};

export function summarize(b: Backup): BackupSummary {
  return {
    profiles: count(b.items['sozvezdie.profiles.v1']),
    pairs: count(b.items['sozvezdie.pairs.v1']),
    spaces: count(b.items[SPACES_KEY]),
    plans: Object.keys(b.plans).length,
    createdAt: b.createdAt,
  };
}

export function parseBackup(text: string): Backup {
  let b: Backup;
  try {
    b = JSON.parse(text);
  } catch {
    throw new Error('Файл не похож на резервную копию: это не JSON.');
  }
  if (!b || b.app !== 'sozvezdie' || b.version !== 1 || typeof b.items !== 'object' || b.items == null) {
    throw new Error('Это не резервная копия «Созвездия» или она из более новой версии приложения.');
  }
  for (const [k, v] of Object.entries(b.items)) {
    if (!k.startsWith(PREFIX) || typeof v !== 'string') throw new Error('Резервная копия повреждена.');
  }
  b.plans = b.plans && typeof b.plans === 'object' ? b.plans : {};
  return b;
}

