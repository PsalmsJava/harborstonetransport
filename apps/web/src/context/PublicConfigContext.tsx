import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { LocationHubDto, PolicySummaryDto, PublicAppSettings } from '../types/domain';

interface PublicConfigContextValue {
  settings: PublicAppSettings | null;
  hubs: LocationHubDto[];
  policies: PolicySummaryDto[];
  loading: boolean;
  reloadConfig: () => Promise<void>;
}

const PublicConfigContext = createContext<PublicConfigContextValue | null>(null);

export function PublicConfigProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<PublicAppSettings | null>(null);
  const [hubs, setHubs] = useState<LocationHubDto[]>([]);
  const [policies, setPolicies] = useState<PolicySummaryDto[]>([]);
  const [loading, setLoading] = useState(true);

  const reloadConfig = useCallback(async () => {
    try {
      const res = await apiRequest<{
        settings: PublicAppSettings | null;
        hubs: LocationHubDto[];
        policies: PolicySummaryDto[];
      }>('/api/public/config');
      setSettings(res.settings);
      setHubs(res.hubs);
      setPolicies(res.policies);
    } catch {
      // Fallback gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadConfig();
  }, [reloadConfig]);

  return (
    <PublicConfigContext.Provider value={{ settings, hubs, policies, loading, reloadConfig }}>
      {children}
    </PublicConfigContext.Provider>
  );
}

export function usePublicConfig(): PublicConfigContextValue {
  const ctx = useContext(PublicConfigContext);
  if (!ctx) throw new Error('usePublicConfig must be used inside PublicConfigProvider');
  return ctx;
}
