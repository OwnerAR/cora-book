import { useEffect, type DependencyList } from "react";

/**
 * Run async work on mount/deps change. Call setState only after `await`
 * inside `task` so react-hooks/set-state-in-effect stays satisfied.
 */
export function useAsyncMount(
  task: (isActive: () => boolean) => Promise<void>,
  deps: DependencyList,
) {
  useEffect(() => {
    let active = true;
    const isActive = () => active;
    void task(isActive).catch(() => {});
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- caller controls deps
  }, deps);
}