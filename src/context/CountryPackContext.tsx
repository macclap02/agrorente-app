/**
 * CountryPackContext.tsx
 * Contexte React global gérant le Country Strategy Pack actif.
 * - Si `VITE_LOCKED_COUNTRY_PACK` est défini (ex. `benin_agriconnect`), le pack est verrouillé en mode dédié.
 * - Sinon, l'utilisateur peut basculer librement entre le mode Pan-Africain et un programme national
 *   (Bénin AgriConnect par défaut pour la vitrine actuelle, Togo ZAAP, Côte d'Ivoire PNIA, Sénégal DER).
 */

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ALL_COUNTRY_PACKS,
  CountryPackId,
  CountryStrategyPack,
  getCountryPackById,
  getLockedCountryPack,
} from '../packs';

const STORAGE_KEY = 'agrorente_active_country_pack_v1';

interface CountryPackContextValue {
  activePack: CountryStrategyPack | null; // null = mode pan-africain libre
  activePackId: CountryPackId | 'panafrican';
  isLocked: boolean;
  availablePacks: CountryStrategyPack[];
  setActivePackId: (id: CountryPackId | 'panafrican') => void;
  defaultCountryName: string;
}

const CountryPackContext = createContext<CountryPackContextValue>({
  activePack: null,
  activePackId: 'panafrican',
  isLocked: false,
  availablePacks: ALL_COUNTRY_PACKS,
  setActivePackId: () => {},
  defaultCountryName: 'Bénin',
});

export const CountryPackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const lockedPack = useMemo(() => getLockedCountryPack(), []);

  const [selectedId, setSelectedId] = useState<CountryPackId | 'panafrican'>(() => {
    if (lockedPack) return lockedPack.id;
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as CountryPackId | 'panafrican' | null;
      if (saved === 'panafrican') return 'panafrican';
      if (saved && getCountryPackById(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    // Par défaut : Mode Pan-Africain neutre (modifiable en 1 clic dans la barre de navigation
    // ou verrouillable via VITE_LOCKED_COUNTRY_PACK pour un déploiement dédié pays)
    return 'panafrican';
  });

  useEffect(() => {
    if (lockedPack) return;
    try {
      localStorage.setItem(STORAGE_KEY, selectedId);
    } catch {
      // ignore
    }
  }, [selectedId, lockedPack]);

  const activePack = useMemo(() => {
    if (lockedPack) return lockedPack;
    if (selectedId === 'panafrican') return null;
    return getCountryPackById(selectedId);
  }, [lockedPack, selectedId]);

  const value = useMemo<CountryPackContextValue>(
    () => ({
      activePack,
      activePackId: lockedPack ? lockedPack.id : selectedId,
      isLocked: Boolean(lockedPack),
      availablePacks: ALL_COUNTRY_PACKS,
      setActivePackId: (id) => {
        if (lockedPack) return;
        setSelectedId(id);
      },
      defaultCountryName: activePack?.countryName || 'Bénin',
    }),
    [activePack, lockedPack, selectedId]
  );

  return <CountryPackContext.Provider value={value}>{children}</CountryPackContext.Provider>;
};

export const useCountryPack = () => useContext(CountryPackContext);
