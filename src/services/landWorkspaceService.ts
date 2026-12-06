/**
 * landWorkspaceService.ts
 * Gestion unifiée des Parcelles (`land_profiles`) et des Projections sauvegardées (`saved_projections`),
 * avec persistance PocketBase + fallback localStorage pour garantir que rien ne se perd hors-ligne.
 */

import { pb, isPocketBaseConfigured } from '../lib/pocketbase';
import type { LandParcel, ParcelChecklist, SavedProjection } from '../types/workspace';

const PARCELS_KEY = (userId: string) => `agrorente_parcels_v2_${userId}`;
const PROJECTIONS_KEY = (userId: string) => `agrorente_projections_v2_${userId}`;

export const DEFAULT_CHECKLIST: ParcelChecklist = {
  titleVerified: false,
  waterSecured: false,
  soilAnalyzed: false,
  budgetReady: false,
  operatorIdentified: false,
};

function readLocal<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocal<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // quota plein
  }
}

export async function listUserParcels(userId: string): Promise<LandParcel[]> {
  const local = readLocal<LandParcel>(PARCELS_KEY(userId));
  if (!isPocketBaseConfigured) return local;

  try {
    const records = await pb.collection('land_profiles').getFullList({
      filter: `user = "${userId}"`,
      sort: '-created',
      requestKey: null,
    });
    const remote: LandParcel[] = records.map((r) => {
      const meta = (typeof r.notes === 'string' && r.notes.startsWith('{') ? (() => {
        try { return JSON.parse(r.notes); } catch { return null; }
      })() : null);

      return {
        id: r.id,
        userId,
        name: r.name || 'Parcelle sans nom',
        country: meta?.country || 'Bénin',
        region: meta?.region || '',
        areaHa: Number(r.area_hectares || r.area || 1),
        soilType: r.soil_type || 'limoneux',
        soilPh: meta?.soilPh,
        topography: meta?.topography || 'plateau',
        waterAccess: r.water_access || 'rain',
        gpsCoordinates: r.gps_coordinates || '',
        features: Array.isArray(r.features) ? r.features : [],
        ownerPresence: meta?.ownerPresence || 'resident',
        photoDataUrl: meta?.photoDataUrl,
        notes: meta ? meta.userNotes || '' : r.notes || '',
        status: meta?.status || 'thinking',
        checklist: { ...DEFAULT_CHECKLIST, ...(meta?.checklist || {}) },
        patrimonial: meta?.patrimonial,
        createdAt: r.created || new Date().toISOString(),
        updatedAt: r.updated || new Date().toISOString(),
      };
    });

    // Fusionne les éventuelles parcelles locales non synchronisées
    const remoteIds = new Set(remote.map((p) => p.id));
    const merged = [...remote, ...local.filter((p) => !remoteIds.has(p.id))];
    writeLocal(PARCELS_KEY(userId), merged);
    return merged;
  } catch {
    return local;
  }
}

export async function saveUserParcel(parcel: LandParcel): Promise<LandParcel> {
  const now = new Date().toISOString();
  const next: LandParcel = {
    ...parcel,
    id: parcel.id || `parcel-${Date.now()}`,
    updatedAt: now,
    createdAt: parcel.createdAt || now,
  };

  // Stockage structuré des métadonnées étendues dans le champ notes JSON pour compatibilité PocketBase immédiate
  const encodedNotes = JSON.stringify({
    country: next.country,
    region: next.region,
    soilPh: next.soilPh,
    topography: next.topography,
    ownerPresence: next.ownerPresence,
    photoDataUrl: next.photoDataUrl,
    status: next.status,
    checklist: next.checklist,
    patrimonial: next.patrimonial,
    userNotes: next.notes,
  });

  if (isPocketBaseConfigured) {
    try {
      const pbPayload = {
        user: next.userId,
        name: next.name,
        area_hectares: next.areaHa,
        soil_type: next.soilType,
        water_access: next.waterAccess,
        gps_coordinates: next.gpsCoordinates,
        features: next.features,
        notes: encodedNotes,
      };
      if (parcel.id && !parcel.id.startsWith('parcel-')) {
        await pb.collection('land_profiles').update(parcel.id, pbPayload);
      } else {
        const created = await pb.collection('land_profiles').create(pbPayload);
        next.id = created.id;
      }
    } catch {
      // Sauvegarde locale assurée ci-dessous
    }
  }

  const all = readLocal<LandParcel>(PARCELS_KEY(next.userId));
  const exists = all.some((p) => p.id === next.id);
  const updatedList = exists ? all.map((p) => (p.id === next.id ? next : p)) : [next, ...all];
  writeLocal(PARCELS_KEY(next.userId), updatedList);
  return next;
}

export async function deleteUserParcel(userId: string, parcelId: string): Promise<void> {
  if (isPocketBaseConfigured && !parcelId.startsWith('parcel-')) {
    try {
      await pb.collection('land_profiles').delete(parcelId);
    } catch {
      // ignore
    }
  }
  const all = readLocal<LandParcel>(PARCELS_KEY(userId));
  writeLocal(
    PARCELS_KEY(userId),
    all.filter((p) => p.id !== parcelId)
  );
}

export function listUserProjections(userId: string): SavedProjection[] {
  return readLocal<SavedProjection>(PROJECTIONS_KEY(userId));
}

export function saveUserProjection(projection: SavedProjection): SavedProjection {
  const next: SavedProjection = {
    ...projection,
    id: projection.id || `proj-${Date.now()}`,
    createdAt: projection.createdAt || new Date().toISOString(),
  };
  const all = readLocal<SavedProjection>(PROJECTIONS_KEY(next.userId));
  const exists = all.some((p) => p.id === next.id);
  const updated = exists ? all.map((p) => (p.id === next.id ? next : p)) : [next, ...all];
  writeLocal(PROJECTIONS_KEY(next.userId), updated);
  return next;
}

export function togglePinProjection(userId: string, projectionId: string): SavedProjection[] {
  const all = readLocal<SavedProjection>(PROJECTIONS_KEY(userId));
  const target = all.find((p) => p.id === projectionId);
  if (!target) return all;
  const updated = all.map((p) => {
    if (p.parcelId && target.parcelId && p.parcelId === target.parcelId) {
      return { ...p, isPinned: p.id === projectionId ? !p.isPinned : false };
    }
    if (p.id === projectionId) return { ...p, isPinned: !p.isPinned };
    return p;
  });
  writeLocal(PROJECTIONS_KEY(userId), updated);
  return updated;
}

export function duplicateProjection(userId: string, projectionId: string): SavedProjection[] {
  const all = readLocal<SavedProjection>(PROJECTIONS_KEY(userId));
  const target = all.find((p) => p.id === projectionId);
  if (!target) return all;
  const copy: SavedProjection = {
    ...target,
    id: `proj-${Date.now()}`,
    title: `${target.title} (variante)`,
    isPinned: false,
    createdAt: new Date().toISOString(),
  };
  const updated = [copy, ...all];
  writeLocal(PROJECTIONS_KEY(userId), updated);
  return updated;
}

export function deleteUserProjection(userId: string, projectionId: string): SavedProjection[] {
  const all = readLocal<SavedProjection>(PROJECTIONS_KEY(userId));
  const updated = all.filter((p) => p.id !== projectionId);
  writeLocal(PROJECTIONS_KEY(userId), updated);
  return updated;
}
