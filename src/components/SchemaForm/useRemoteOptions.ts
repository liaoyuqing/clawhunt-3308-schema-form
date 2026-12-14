import { useCallback, useEffect, useRef, useState } from 'react';
import type { FieldOption } from '../../schema/types';

export interface RemoteOptionsState {
  options: FieldOption[];
  loading: boolean;
  search: (keyword: string) => void;
  reload: () => void;
}

/**
 * 异步选项加载：首次挂载加载空关键词结果，onSearch 时按关键词重新加载。
 * 用递增序号丢弃过期响应，快速连续搜索只保留最后一次结果。
 */
export function useRemoteOptions(
  loader: (keyword: string) => Promise<FieldOption[]>,
  fallback: FieldOption[] = [],
): RemoteOptionsState {
  const [options, setOptions] = useState<FieldOption[]>(fallback);
  const [loading, setLoading] = useState(false);
  const sequence = useRef(0);

  const load = useCallback(
    async (keyword: string) => {
      const current = sequence.current + 1;
      sequence.current = current;
      setLoading(true);
      try {
        const result = await loader(keyword);
        if (current === sequence.current) setOptions(result);
      } catch {
        if (current === sequence.current) setOptions([]);
      } finally {
        if (current === sequence.current) setLoading(false);
      }
    },
    [loader],
  );

  useEffect(() => {
    void load('');
    return () => {
      sequence.current += 1;
    };
  }, [load]);

  return {
    options,
    loading,
    search: (keyword: string) => {
      void load(keyword);
    },
    reload: () => {
      void load('');
    },
  };
}
