"use client";
import { api, errorMessage } from "@/lib/http";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
export function useResource<T>(
  path: string | null,
  schema: z.ZodType<T>,
  poll = false,
) {
  const [state, setState] = useState<{
    path: string | null;
    data?: T;
    error: string;
    loading: boolean;
  }>({ path: null, error: "", loading: true });
  const [revision, setRevision] = useState(0);
  const schemaRef = useRef(schema);
  schemaRef.current = schema;
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const data = await api(path, schemaRef.current, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted)
          setState({ path, data, error: "", loading: false });
      } catch (error) {
        if (!controller.signal.aborted)
          setState({ path, error: errorMessage(error), loading: false });
      } finally {
        if (poll && !controller.signal.aborted) timer = setTimeout(load, 5000);
      }
    };
    void load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, revision, poll]);
  const current =
    state.path === path
      ? state
      : { path, data: undefined, error: "", loading: !!path };
  return { ...current, reload: () => setRevision((v) => v + 1) };
}
export function useAction() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [failed, setFailed] = useState(false);
  const lock = useRef(false);
  const keys = useRef(new Map<string, string>());
  const requestId = (key: string) => {
    if (!keys.current.has(key)) keys.current.set(key, crypto.randomUUID());
    return keys.current.get(key)!;
  };
  async function run(
    task: () => Promise<unknown>,
    success = "İşlem kaydedildi.",
  ) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      await task();
      setMessage(success);
      return true;
    } catch (error) {
      setFailed(true);
      setMessage(errorMessage(error));
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return {
    busy,
    message,
    failed,
    run,
    requestId,
    forget: (key: string) => keys.current.delete(key),
  };
}
