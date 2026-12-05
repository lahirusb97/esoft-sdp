"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";

/** Loads data from the API and sends signed-out users to the login page. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ path: string; data?: T; error?: string }>({ path });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    api<T>(path)
      .then((data) => !ignore && setState({ path, data }))
      .catch((e: ApiError) => {
        if (ignore) return;
        // Full page load on purpose: it drops anything held for the old session.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        if (e.status === 401) window.location.assign("/login");
        else setState({ path, error: e.message });
      });
    return () => {
      ignore = true;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  // Results for an earlier path are never shown for the current one.
  const current = state.path === path ? state : undefined;
  return { data: current?.data, error: current?.error, reload };
}

/** Runs a change, tracking progress and the message to show afterwards. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function run(work: () => Promise<unknown>, success = ""): Promise<boolean> {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
      setNotice(success);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { run, busy, error, notice };
}
