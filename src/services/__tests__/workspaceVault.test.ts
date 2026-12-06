import { describe, it, expect, beforeEach } from 'vitest';
import { canUsePatrimonialVault, getMaxParcels } from '../../utils/premium';
import {
  issueNewRecoveryCode,
  loadVaultConfig,
  revokeRecoveryCode,
  setVaultPin,
  verifyNotaryTransmissionAccess,
  verifyVaultPin,
} from '../vaultService';

// Mock localStorage for Node/Vitest environment if absent
const memStore = new Map<string, string>();
if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => memStore.get(k) ?? null,
      setItem: (k: string, v: string) => memStore.set(k, v),
      removeItem: (k: string) => memStore.delete(k),
      clear: () => memStore.clear(),
    },
    configurable: true,
  });
}

describe('Workspace Tier Rules & Patrimonial Vault', () => {
  beforeEach(() => {
    memStore.clear();
  });

  it('enforces parcel quotas (1 free, unlimited paid) and excludes 2000 FCFA seasonal pass from Patrimonial Vault', () => {
    const freeUser = { id: 'u1', subscription_tier: 'free' } as never;
    const seasonalUser = { id: 'u2', subscription_tier: 'seasonal' } as never;
    const farmerUser = { id: 'u3', subscription_tier: 'farmer' } as never;
    const investorUser = { id: 'u4', subscription_tier: 'investor' } as never;

    expect(getMaxParcels(freeUser)).toBe(1);
    expect(getMaxParcels(seasonalUser)).toBe(Infinity);
    expect(getMaxParcels(farmerUser)).toBe(Infinity);

    // Points 2 & 3 exclus du gratuit et du Pass Campagne (2 000 FCFA)
    expect(canUsePatrimonialVault(freeUser)).toBe(false);
    expect(canUsePatrimonialVault(seasonalUser)).toBe(false);
    expect(canUsePatrimonialVault(farmerUser)).toBe(true);
    expect(canUsePatrimonialVault(investorUser)).toBe(true);
  });

  it('hashes and verifies 6-digit PIN securely and supports Notary recovery + revocation', async () => {
    const initial = await loadVaultConfig('u-farmer', 'owner@example.com', 'Koffi Mensah');
    const withPin = await setVaultPin(initial, '482910');
    expect(withPin.pinHash).toBeTruthy();
    expect(withPin.pinHash).not.toContain('482910');

    expect(await verifyVaultPin(withPin, '482910')).toBe(true);
    expect(await verifyVaultPin(withPin, '000000')).toBe(false);

    const { config: withCode, plainCode } = await issueNewRecoveryCode(withPin, []);
    expect(plainCode.startsWith('AGRO-')).toBe(true);

    // Accès notaire valide
    const granted = await verifyNotaryTransmissionAccess({
      ownerEmail: 'owner@example.com',
      recoveryCode: plainCode,
      notaryOffice: 'Étude Me Diallo',
      requesterName: 'Me Diallo',
    });
    expect(granted.granted).toBe(true);

    // Mauvais code refusé
    const denied = await verifyNotaryTransmissionAccess({
      ownerEmail: 'owner@example.com',
      recoveryCode: 'AGRO-ZZZZ-ZZZZ-ZZZZ',
      notaryOffice: 'Inconnu',
      requesterName: 'Test',
    });
    expect(denied.granted).toBe(false);

    // Révocation empêche tout nouvel accès
    await revokeRecoveryCode(withCode);
    const afterRevoke = await verifyNotaryTransmissionAccess({
      ownerEmail: 'owner@example.com',
      recoveryCode: plainCode,
      notaryOffice: 'Étude Me Diallo',
      requesterName: 'Me Diallo',
    });
    expect(afterRevoke.granted).toBe(false);
  });
});
