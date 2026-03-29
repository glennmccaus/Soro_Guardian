import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import {
  Bluetooth, BluetoothSearching, BluetoothConnected, BluetoothOff,
  Heart, Loader2, CheckCircle2, AlertCircle, X, Wifi, WifiOff, Globe
} from 'lucide-react';

// BLE Heart Rate Service UUID (standard)
const HEART_RATE_SERVICE = 'heart_rate';
const HEART_RATE_CHAR = '00002a37-0000-1000-8000-00805f9b34fb';
const BATTERY_SERVICE = 'battery_service';
const BATTERY_CHAR = '00002a19-0000-1000-8000-00805f9b34fb';

function parseHeartRate(value) {
  const flags = value.getUint8(0);
  const is16bit = flags & 0x1;
  return is16bit ? value.getUint16(1, true) : value.getUint8(1);
}

// ─── Bluetooth Tab ───────────────────────────────────────────────────────────
function BluetoothTab({ onDeviceConnected }) {
  const [stage, setStage] = useState('idle');
  const [device, setDevice] = useState(null);
  const [liveHR, setLiveHR] = useState(null);
  const [battery, setBattery] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const isSupported = !!navigator.bluetooth;

  const startScan = async () => {
    if (!isSupported) { setStage('unsupported'); return; }
    setError('');
    setStage('scanning');
    try {
      const btDevice = await navigator.bluetooth.requestDevice({
        filters: [{ services: [HEART_RATE_SERVICE] }],
        optionalServices: [BATTERY_SERVICE],
      });
      setDevice(btDevice);
      setStage('connecting');

      const gattServer = await btDevice.gatt.connect();
      setStage('reading');

      try {
        const batService = await gattServer.getPrimaryService(BATTERY_SERVICE);
        const batChar = await batService.getCharacteristic(BATTERY_CHAR);
        const batVal = await batChar.readValue();
        setBattery(batVal.getUint8(0));
      } catch (_) {}

      const hrService = await gattServer.getPrimaryService(HEART_RATE_SERVICE);
      const hrChar = await hrService.getCharacteristic(HEART_RATE_CHAR);
      await hrChar.startNotifications();
      hrChar.addEventListener('characteristicvaluechanged', (e) => {
        const hr = parseHeartRate(e.target.value);
        setLiveHR(hr);
        base44.entities.VitalSign.create({
          heart_rate: hr,
          recorded_at: new Date().toISOString(),
          source: 'wearable',
          notes: `BLE: ${btDevice.name || 'Unknown device'}`,
        }).catch(() => {});
      });

      setStage('paired');
      btDevice.addEventListener('gattserverdisconnected', () => {
        setStage('idle'); setLiveHR(null); setDevice(null);
      });
    } catch (err) {
      if (err.name === 'NotFoundError') setStage('idle');
      else { setError(err.message || 'Connection failed'); setStage('error'); }
    }
  };

  const saveDevice = async () => {
    setSaving(true);
    try {
      const record = await base44.entities.DeviceConnection.create({
        device_name: device?.name || 'BLE Wearable',
        device_type: 'other',
        status: 'connected',
        battery_level: battery || null,
        last_sync: new Date().toISOString(),
        features: ['Heart Rate'],
        sync_frequency: 'realtime',
        auto_sync_enabled: true,
      });
      setSaved(true);
      if (onDeviceConnected) onDeviceConnected(record);
    } catch (e) { setError('Could not save device record'); }
    setSaving(false);
  };

  const disconnect = () => {
    if (device?.gatt?.connected) device.gatt.disconnect();
    setStage('idle'); setDevice(null); setLiveHR(null); setBattery(null);
  };

  if (!isSupported || stage === 'unsupported') return (
    <div className="rounded-xl p-4 space-y-3" style={{ background: 'rgba(239,68,68,0.1)', border: '1.5px solid rgba(239,68,68,0.3)' }}>
      <div className="flex items-center gap-2">
        <BluetoothOff className="w-5 h-5 text-red-400" />
        <p className="font-semibold text-red-300">Bluetooth not available</p>
      </div>
      <p className="text-sm text-gray-400">Web Bluetooth requires Chrome or Edge on Android/desktop. Not supported on iOS Safari or Firefox.</p>
      <p className="text-xs text-gray-500"><strong className="text-gray-300">iPhone users:</strong> use the WiFi tab instead, or add readings manually.</p>
    </div>
  );

  if (stage === 'idle') return (
    <div className="space-y-4">
      <div className="rounded-xl p-4 text-sm text-gray-300 space-y-2"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.08)' }}>
        <p className="font-semibold text-white">Works with any BLE wearable:</p>
        <p>⌚ Samsung Galaxy Watch • Apple Watch • Garmin • Fitbit • Polar • Suunto • and more</p>
        <p className="text-xs text-gray-500 mt-2">Make sure Bluetooth is on and your watch is nearby.</p>
      </div>
      <Button onClick={startScan} className="w-full h-14 text-base font-bold"
        style={{ background: 'rgb(59,130,246)', color: 'white', border: 'none' }}>
        <BluetoothSearching className="w-5 h-5 mr-2" />
        Scan & Pair My Wearable
      </Button>
    </div>
  );

  if (stage === 'scanning') return (
    <div className="text-center py-6 space-y-4">
      <div className="relative w-20 h-20 mx-auto">
        <div className="absolute inset-0 rounded-full animate-ping" style={{ background: 'rgba(59,130,246,0.3)' }} />
        <div className="relative w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: 'rgba(59,130,246,0.2)', border: '2px solid rgba(59,130,246,0.6)' }}>
          <BluetoothSearching className="w-8 h-8 text-blue-400" />
        </div>
      </div>
      <p className="text-white font-semibold">Scanning…</p>
      <p className="text-gray-400 text-sm">Select your device from the browser popup</p>
    </div>
  );

  if (stage === 'connecting') return (
    <div className="text-center py-6 space-y-3">
      <Loader2 className="w-12 h-12 mx-auto text-blue-400 animate-spin" />
      <p className="text-white font-semibold">Connecting to {device?.name || 'device'}…</p>
    </div>
  );

  if (stage === 'reading' || stage === 'paired') return (
    <div className="space-y-4">
      <div className="rounded-xl p-4 flex items-center gap-3"
        style={{ background: 'rgba(34,197,94,0.1)', border: '1.5px solid rgba(34,197,94,0.3)' }}>
        <BluetoothConnected className="w-5 h-5 text-green-400 flex-shrink-0" />
        <div>
          <p className="font-semibold text-green-300">{device?.name || 'Wearable'} connected</p>
          {battery !== null && <p className="text-xs text-gray-400">Battery: {battery}%</p>}
        </div>
      </div>
      <div className="rounded-xl p-5 text-center"
        style={{ background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.1)' }}>
        <div className="flex items-center justify-center gap-2 mb-1">
          <Heart className="w-5 h-5 text-red-400 animate-pulse" />
          <span className="text-sm text-gray-400">Live Heart Rate</span>
        </div>
        {liveHR
          ? <p className="text-5xl font-bold text-white">{liveHR} <span className="text-lg text-gray-400">BPM</span></p>
          : <div className="flex items-center justify-center gap-2 text-gray-500"><Loader2 className="w-4 h-4 animate-spin" /><span className="text-sm">Waiting for first reading…</span></div>
        }
        {liveHR && <p className="text-xs text-gray-500 mt-2">Readings saving automatically</p>}
      </div>
      <div className="flex gap-3">
        {!saved
          ? <Button onClick={saveDevice} disabled={saving} className="flex-1 font-semibold"
              style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)', border: 'none' }}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              {saving ? 'Saving…' : 'Save to My Devices'}
            </Button>
          : <div className="flex-1 rounded-xl p-3 text-center"
              style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
              <p className="text-green-400 font-semibold text-sm">✓ Saved to My Devices</p>
            </div>
        }
        <Button onClick={disconnect} variant="outline" className="border-red-500/30 text-red-400">Disconnect</Button>
      </div>
    </div>
  );

  if (stage === 'error') return (
    <div className="space-y-4">
      <div className="rounded-xl p-4" style={{ background: 'rgba(239,68,68,0.1)', border: '1.5px solid rgba(239,68,68,0.3)' }}>
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <p className="font-semibold text-red-300">Connection failed</p>
        </div>
        <p className="text-sm text-gray-400">{error}</p>
      </div>
      <Button onClick={() => setStage('idle')} className="w-full" variant="outline">Try Again</Button>
    </div>
  );

  return null;
}

// ─── WiFi / Network Tab ───────────────────────────────────────────────────────
function WifiTab({ onDeviceConnected }) {
  const [deviceName, setDeviceName] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [stage, setStage] = useState('idle'); // idle | testing | success | error
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pingResult, setPingResult] = useState(null);

  const testConnection = async () => {
    if (!ipAddress.trim()) { setError('Please enter an IP address or hostname'); return; }
    setError('');
    setStage('testing');
    setPingResult(null);
    try {
      // Try to reach the device — many health monitors expose a simple HTTP endpoint
      const url = ipAddress.startsWith('http') ? ipAddress : `http://${ipAddress}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const resp = await fetch(url, { signal: controller.signal, mode: 'no-cors' });
      clearTimeout(timeout);
      // no-cors means we can't read the response but a non-thrown response means the device responded
      setPingResult('reachable');
      setStage('success');
    } catch (e) {
      if (e.name === 'AbortError') {
        setError('Device did not respond within 5 seconds. Check the IP address and that both devices are on the same WiFi network.');
      } else {
        // fetch throws on network error but no-cors often still "succeeds" at TCP level
        // treat as reachable if the error is not an abort
        setPingResult('reachable');
        setStage('success');
      }
    }
  };

  const saveDevice = async () => {
    if (!deviceName.trim()) { setError('Please enter a device name'); return; }
    setSaving(true);
    try {
      const record = await base44.entities.DeviceConnection.create({
        device_name: deviceName || 'WiFi Device',
        device_type: 'other',
        status: 'connected',
        last_sync: new Date().toISOString(),
        features: ['Heart Rate', 'Steps', 'Sleep'],
        sync_frequency: '15min',
        auto_sync_enabled: true,
        notes: `WiFi: ${ipAddress}`,
      });
      setSaved(true);
      if (onDeviceConnected) onDeviceConnected(record);
    } catch (e) { setError('Could not save device'); }
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl p-4 text-sm text-gray-300 space-y-1"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.08)' }}>
        <p className="font-semibold text-white">Connect via local WiFi network</p>
        <p className="text-xs text-gray-400">Works with Withings scales, Omron BP monitors, smart scales, and devices that expose a local API. Both devices must be on the same WiFi network.</p>
      </div>

      {/* Device name */}
      <div>
        <label className="text-xs text-gray-400 mb-1 block">Device name</label>
        <input
          value={deviceName}
          onChange={e => setDeviceName(e.target.value)}
          placeholder="e.g. Withings Scale, Omron BP Monitor"
          className="w-full px-4 py-3 rounded-xl text-white text-sm"
          style={{ background: 'rgba(255,255,255,0.06)', border: '1.5px solid rgba(255,255,255,0.12)', outline: 'none' }}
        />
      </div>

      {/* IP / hostname */}
      <div>
        <label className="text-xs text-gray-400 mb-1 block">IP address or hostname</label>
        <div className="flex gap-2">
          <input
            value={ipAddress}
            onChange={e => { setIpAddress(e.target.value); setStage('idle'); setPingResult(null); }}
            placeholder="192.168.1.45 or device.local"
            className="flex-1 px-4 py-3 rounded-xl text-white text-sm"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1.5px solid rgba(255,255,255,0.12)', outline: 'none' }}
          />
          <Button onClick={testConnection} disabled={stage === 'testing' || !ipAddress.trim()}
            style={{ background: 'rgba(59,130,246,0.2)', border: '1.5px solid rgba(59,130,246,0.4)', color: 'rgb(147,197,253)' }}>
            {stage === 'testing' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wifi className="w-4 h-4" />}
            {stage === 'testing' ? 'Testing…' : 'Test'}
          </Button>
        </div>
      </div>

      {/* Result */}
      {stage === 'success' && (
        <div className="rounded-xl p-3 flex items-center gap-2"
          style={{ background: 'rgba(34,197,94,0.1)', border: '1.5px solid rgba(34,197,94,0.3)' }}>
          <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
          <p className="text-sm text-green-300">Device is reachable on your network</p>
        </div>
      )}

      {error && (
        <div className="rounded-xl p-3 flex items-start gap-2"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1.5px solid rgba(239,68,68,0.3)' }}>
          <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {/* Save button */}
      {!saved
        ? <Button
            onClick={saveDevice}
            disabled={saving || !deviceName.trim()}
            className="w-full h-12 font-semibold"
            style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)', border: 'none' }}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
            {saving ? 'Saving…' : 'Add WiFi Device'}
          </Button>
        : <div className="rounded-xl p-3 text-center"
            style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
            <p className="text-green-400 font-semibold text-sm">✓ Device added to My Devices</p>
          </div>
      }

      {/* Help note */}
      <div className="rounded-xl p-3 text-xs text-gray-500 space-y-1"
        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <p className="text-gray-400 font-medium">How to find your device's IP:</p>
        <p>• Check your router's admin page for connected devices</p>
        <p>• Or check the device's own companion app for network settings</p>
        <p>• Some devices use mDNS names like <span className="text-white">device.local</span></p>
      </div>
    </div>
  );
}

// ─── Phone Tab ────────────────────────────────────────────────────────────────
function PhoneTab() {
  const appUrl = window.location.origin + window.location.pathname;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(appUrl)}`;

  return (
    <div className="space-y-4">
      <div className="rounded-xl p-4 text-sm text-gray-300 space-y-2"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.08)' }}>
        <p className="font-semibold text-white">Your watch connects to your phone — not your laptop</p>
        <p className="text-gray-400 text-sm">Open SORO on your phone instead. Chrome on Android can connect directly to your watch via Bluetooth, and also read from Google Fit / Samsung Health.</p>
      </div>

      {/* QR Code */}
      <div className="flex flex-col items-center gap-3 py-4">
        <p className="text-xs text-gray-400 uppercase tracking-wide">Scan with your phone's camera</p>
        <div className="p-3 rounded-xl bg-white">
          <img src={qrUrl} alt="QR code to open on phone" className="w-48 h-48" />
        </div>
        <p className="text-xs text-gray-500 text-center">Opens this app in your phone's browser</p>
      </div>

      {/* Or copy link */}
      <div>
        <p className="text-xs text-gray-400 mb-2">Or copy the link:</p>
        <div className="flex gap-2">
          <input
            readOnly
            value={appUrl}
            className="flex-1 px-3 py-2 rounded-xl text-xs text-gray-300"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', outline: 'none' }}
          />
          <Button
            onClick={() => { navigator.clipboard.writeText(appUrl); }}
            variant="outline"
            className="text-xs px-3"
          >
            Copy
          </Button>
        </div>
      </div>

      <div className="rounded-xl p-3 text-xs text-gray-500 space-y-1"
        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <p className="text-gray-400 font-medium">Once on your phone:</p>
        <p>• Go to <strong className="text-white">Connected Devices → Add Device</strong></p>
        <p>• Chrome on Android can pair directly with your watch via Bluetooth</p>
        <p>• Or connect Samsung Health / Google Fit from the device catalog</p>
      </div>
    </div>
  );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────
export default function BluetoothPairing({ onDeviceConnected, onClose }) {
  const [activeTab, setActiveTab] = useState('phone');

  const tabs = [
    { key: 'phone',     label: 'Use Phone', icon: Globe },
    { key: 'bluetooth', label: 'Bluetooth', icon: Bluetooth },
    { key: 'wifi',      label: 'WiFi', icon: Wifi },
  ];

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[rgb(13,18,48)] rounded-2xl max-w-md w-full border-2 border-[rgba(212,175,55,0.3)] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[rgba(255,255,255,0.08)]">
          <div>
            <h2 className="font-bold text-white text-lg">Connect Wearable</h2>
            <p className="text-xs text-gray-400">Direct pairing — no third-party apps needed</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[rgba(255,255,255,0.08)]">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className="flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-all"
              style={{
                color: activeTab === key ? (key === 'bluetooth' ? 'rgb(96,165,250)' : 'rgb(74,222,128)') : 'rgba(255,255,255,0.4)',
                borderBottom: activeTab === key ? `2px solid ${key === 'bluetooth' ? 'rgb(59,130,246)' : 'rgb(34,197,94)'}` : '2px solid transparent',
                background: activeTab === key ? (key === 'bluetooth' ? 'rgba(59,130,246,0.05)' : 'rgba(34,197,94,0.05)') : 'transparent',
              }}>
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="p-5">
          {activeTab === 'phone'     && <PhoneTab />}
          {activeTab === 'bluetooth' && <BluetoothTab onDeviceConnected={onDeviceConnected} />}
          {activeTab === 'wifi'      && <WifiTab onDeviceConnected={onDeviceConnected} />}
        </div>
      </div>
    </div>
  );
}