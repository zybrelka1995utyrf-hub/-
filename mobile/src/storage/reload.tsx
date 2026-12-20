import { createContext, Fragment, useCallback, useContext, useState, type ReactNode } from 'react';

/**
 * После восстановления из резервной копии все хранилища должны заново прочитать данные.
 * Проще всего — пересоздать дерево провайдеров с новым ключом.
 */
const ReloadContext = createContext<() => void>(() => {});

export function DataReloadRoot({ children }: { children: ReactNode }) {
  const [gen, setGen] = useState(0);
  const reload = useCallback(() => setGen((g) => g + 1), []);
  return (
    <ReloadContext.Provider value={reload}>
      <Fragment key={gen}>{children}</Fragment>
    </ReloadContext.Provider>
  );
}

export const useDataReload = () => useContext(ReloadContext);
