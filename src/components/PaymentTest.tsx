// src/components/PaymentTest.tsx
// Composant de test pour valider l'intégration des paiements
// Utilisé en développement pour vérifier CinetPay et Flutterwave

import { useState } from 'react';
import { paymentService } from '../services/paymentService';
import { flutterwaveService } from '../services/flutterwaveService';
import { useAuth } from '../context/AuthContext';

export function PaymentTest() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [countryCode, setCountryCode] = useState('BJ');
  const [phoneNumber, setPhoneNumber] = useState('');

  const handleTestPayment = async (planId: 'seasonal' | 'farmer' | 'investor') => {
    if (!user) {
      setResult('❌ Connectez-vous d\'abord');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      // Détection du provider selon le pays
      const provider = paymentService.detectBestProvider(countryCode);
      const methods = paymentService.getPaymentMethodsForCountry(countryCode);

      console.log('🌍 Pays:', countryCode);
      console.log('💳 Provider détecté:', provider);
      console.log('📱 Méthodes disponibles:', methods);

      // Lancer le paiement
      await paymentService.initiatePayment(planId, user.id, {
        countryCode,
        phoneNumber: phoneNumber || undefined,
        provider: provider === 'auto' ? undefined : provider,
      });

      setResult(`✅ Paiement ${planId} initié avec ${provider}`);
    } catch (error) {
      console.error('❌ Erreur paiement:', error);
      setResult(`❌ Erreur: ${error instanceof Error ? error.message : 'Inconnue'}`);
    } finally {
      setLoading(false);
    }
  };

  const testCinetPayConfig = () => {
    const apikey = import.meta.env.VITE_CINETPAY_APIKEY;
    const siteId = import.meta.env.VITE_CINETPAY_SITE_ID;
    const mode = import.meta.env.VITE_CINETPAY_MODE;

    const hasSdk = typeof (window as unknown as { CinetPay?: unknown }).CinetPay !== 'undefined';

    return {
      hasApiKey: apikey && !apikey.includes('votre_') && apikey !== 'SANDBOX_API_KEY',
      hasSiteId: siteId && !siteId.includes('votre_') && siteId !== 'SANDBOX_SITE_ID',
      mode,
      hasSdk,
      isConfigured: hasSdk,
    };
  };

  const testFlutterwaveConfig = () => {
    const publicKey = import.meta.env.VITE_FLUTTERWAVE_PUBLIC_KEY;
    const secretKey = import.meta.env.VITE_FLUTTERWAVE_SECRET_KEY;
    const sandbox = import.meta.env.VITE_FLUTTERWAVE_SANDBOX;

    return {
      hasPublicKey: publicKey && !publicKey.includes('xxx') && publicKey !== 'FLWPUBK_TEST-xxx',
      hasSecretKey: secretKey && !secretKey.includes('xxx') && secretKey !== 'FLWSECK_TEST-xxx',
      sandbox,
    };
  };

  const cinetpayStatus = testCinetPayConfig();
  const flutterwaveStatus = testFlutterwaveConfig();

  return (
    <div className="p-6 max-w-2xl mx-auto bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-green-800">
        🧪 Test des Paiements
      </h2>

      {/* Status Configuration */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-semibold mb-2">📊 Configuration</h3>
        
        <div className="mb-3">
          <p className="text-sm font-medium text-gray-700">CinetPay:</p>
          <ul className="text-xs space-y-1 ml-4">
            <li className={cinetpayStatus.hasApiKey ? 'text-green-600' : 'text-red-500'}>
              {cinetpayStatus.hasApiKey ? '✅' : '❌'} API Key configurée
            </li>
            <li className={cinetpayStatus.hasSiteId ? 'text-green-600' : 'text-red-500'}>
              {cinetpayStatus.hasSiteId ? '✅' : '❌'} Site ID configuré
            </li>
            <li className={cinetpayStatus.hasSdk ? 'text-green-600' : 'text-red-500'}>
              {cinetpayStatus.hasSdk ? '✅' : '❌'} SDK chargé
            </li>
            <li className="text-blue-600">
              ℹ️ Mode: {cinetpayStatus.mode || 'SANDBOX (défaut)'}
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-medium text-gray-700">Flutterwave:</p>
          <ul className="text-xs space-y-1 ml-4">
            <li className={flutterwaveStatus.hasPublicKey ? 'text-green-600' : 'text-red-500'}>
              {flutterwaveStatus.hasPublicKey ? '✅' : '❌'} Public Key configurée
            </li>
            <li className={flutterwaveStatus.hasSecretKey ? 'text-green-600' : 'text-red-500'}>
              {flutterwaveStatus.hasSecretKey ? '✅' : '❌'} Secret Key configurée
            </li>
            <li className="text-blue-600">
              ℹ️ Sandbox: {flutterwaveStatus.sandbox === 'true' ? 'Oui' : 'Non'}
            </li>
          </ul>
        </div>
      </div>

      {/* Sélection Pays */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Pays (pour détection auto du provider)
        </label>
        <select
          value={countryCode}
          onChange={(e) => setCountryCode(e.target.value)}
          className="w-full p-2 border border-gray-300 rounded-md"
        >
          <option value="BJ">🇧🇯 Bénin (CinetPay)</option>
          <option value="SN">🇸🇳 Sénégal (CinetPay)</option>
          <option value="CI">🇨🇮 Côte d'Ivoire (CinetPay)</option>
          <option value="TG">🇹🇬 Togo (Flutterwave - Moov)</option>
          <option value="GH">🇬🇭 Ghana (Flutterwave)</option>
          <option value="KE">🇰🇪 Kenya (Flutterwave - M-Pesa)</option>
          <option value="NG">🇳🇬 Nigeria (Flutterwave)</option>
        </select>
        <p className="text-xs text-gray-500 mt-1">
          Provider suggéré: {paymentService.detectBestProvider(countryCode)}
        </p>
      </div>

      {/* Numéro de téléphone (optionnel) */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Numéro de téléphone (optionnel, pour Flutterwave)
        </label>
        <input
          type="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="Ex: 22997000000"
          className="w-full p-2 border border-gray-300 rounded-md"
        />
        {phoneNumber && (
          <p className="text-xs text-blue-600 mt-1">
            Réseau détecté: {flutterwaveService.detectNetworkFromPhone(phoneNumber)}
          </p>
        )}
      </div>

      {/* Boutons de test */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <button
          onClick={() => handleTestPayment('seasonal')}
          disabled={loading || !user}
          className="p-3 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
        >
          {loading ? '⏳...' : '🌱 Pass Campagne (2000 F)'}
        </button>

        <button
          onClick={() => handleTestPayment('farmer')}
          disabled={loading || !user}
          className="p-3 bg-green-700 text-white rounded-md hover:bg-green-800 disabled:opacity-50"
        >
          {loading ? '⏳...' : '👨‍🌾 Pack Exploitant (9900 F)'}
        </button>

        <button
          onClick={() => handleTestPayment('investor')}
          disabled={loading || !user}
          className="p-3 bg-green-800 text-white rounded-md hover:bg-green-900 disabled:opacity-50"
        >
          {loading ? '⏳...' : '💼 Pack Investisseur (49000 F)'}
        </button>
      </div>

      {!user && (
        <p className="text-sm text-orange-600 mb-4">
          ⚠️ Connectez-vous pour tester les paiements
        </p>
      )}

      {/* Résultat */}
      {result && (
        <div className={`p-3 rounded-md ${result.includes('✅') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {result}
        </div>
      )}

      {/* Instructions */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg text-sm">
        <h4 className="font-semibold mb-2">📖 Comment tester:</h4>
        <ol className="list-decimal ml-4 space-y-1 text-gray-700">
          <li>En localhost: le paiement est simulé (bypass auto)</li>
          <li>Avec clés CinetPay: vrai popup sandbox s'ouvre</li>
          <li>Numéro test: utilisez n'importe quel numéro (07 XX XX XX XX)</li>
          <li>Validation: vous serez redirigé vers /payment-success</li>
        </ol>
      </div>

      {/* Documentation */}
      <div className="mt-4 text-xs text-gray-500">
        <p>📚 Documentation: <a href="https://docs.cinetpay.com/" target="_blank" className="text-blue-600 hover:underline">docs.cinetpay.com</a></p>
        <p>🔧 Dashboard: <a href="https://client.cinetpay.com/" target="_blank" className="text-blue-600 hover:underline">client.cinetpay.com</a></p>
      </div>
    </div>
  );
}

export default PaymentTest;
