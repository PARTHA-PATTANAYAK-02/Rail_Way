import { useEffect, useState } from "react";

const DEFAULT_CONFIG = {
  railradar: true,
  rapidapi: true,
  gemini: true,
  loaded: false,
};

let cachedConfig = null;
let configPromise = null;

export async function fetchServerConfig() {
  if (cachedConfig) return cachedConfig;
  if (!configPromise) {
    configPromise = fetch("/api/config")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const next = {
          railradar: Boolean(json?.railradar),
          rapidapi: Boolean(json?.rapidapi),
          gemini: Boolean(json?.gemini),
          loaded: true,
        };
        cachedConfig = next;
        return next;
      })
      .catch(() => {
        // Keep proxy endpoints usable even if config endpoint is momentarily busy
        configPromise = null;
        return { ...DEFAULT_CONFIG, loaded: true };
      });
  }
  return configPromise;
}

export function useServerConfig() {
  const [config, setConfig] = useState(() => cachedConfig || DEFAULT_CONFIG);

  useEffect(() => {
    if (cachedConfig) return;
    let mounted = true;
    fetchServerConfig().then((cfg) => {
      if (mounted) setConfig(cfg);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return config;
}
