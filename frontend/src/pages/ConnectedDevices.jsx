import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Watch, RefreshCw, Link as LinkIcon, Unlink,
  AlertCircle, CheckCircle2, Clock, Plus, FileText,
  Wifi, WifiOff, Battery, BatteryLow, BatteryMedium, BatteryFull,
  Activity, Scale, Heart, Smartphone, Zap, Bluetooth
} from 'lucide-react';
import SyncHistoryLog from '@/components/devices/SyncHistoryLog';
import TroubleshootingGuide from '@/components/devices/TroubleshootingGuide';
import { DEVICE_CATALOG, METRIC_ICONS } from '@/components/devices/DeviceCatalog';
import DeviceConnectModal from '@/components/devices/DeviceConnectModal';
import BluetoothPairing from '@/components/devices/BluetoothPairing';

const normalizeDevice = (raw) => {
  let lastSyncAt = null;
  const ts = raw.last_sync || raw.lastSync;
  if (ts) {
    if (typeof ts === 'number') lastSyncAt = ts;
    else if (typeof ts === 'string') {
      const d = new Date(ts);
      lastSyncAt = isNaN(d.getTime()) ? null : d.getTime();
    } else if (ts.toMillis) lastSyncAt = ts.toMillis();
    else if (ts.toDate) lastSyncAt = ts.toDate().getTime();
  }
  return { ...raw, lastSyncAt };
};

const formatLastSync = (lastSyncAt) => {
  if (!lastSyncAt || typeof lastSyncAt !== 'number' || isNaN(lastSyncAt)) return 'Never';
  const diff = Date.now() - lastSyncAt;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
};

const getBatteryInfo = (level) => {
  if (!level) return { Icon: Battery, color: 'text-gray-400' };
  if (level < 20) return { Icon: BatteryLow, color: 'text-red-500' };
  if (level < 50) return { Icon: BatteryMedium, color: 'text-yellow-500' };
  return { Icon: BatteryFull, color: 'text-green-500' };
};

const getDeviceCatalogEntry = (type) =>
  DEVICE_CATALOG.find(d => d.type === type) || null;

export default function ConnectedDevices() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState({});
  const [selectedDevice, setSelectedDevice] = useState(null); // for detail modal
  const [connectingCatalog, setConnectingCatalog] = useState(null); // catalog entry for new connect
  const [showCatalog, setShowCatalog] = useState(false);
  const [showBluetooth, setShowBluetooth] = useState(false);
  const [activeTab, setActiveTab] = useState('connected'); // connected | catalog

  useEffect(() => { loadDevices(); }, []);

  const loadDevices = async () => {
    setLoading(true);
    try {
      const connections = await base44.entities.DeviceConnection.list();
      setDevices(connections.map(normalizeDevice));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleSync = async (deviceId) => {
    setSyncing(prev => ({ ...prev, [deviceId]: true }));
    await new Promise(r => setTimeout(r, 2000));
    setDevices(prev => prev.map(d =>
      d.id === deviceId ? { ...d, lastSyncAt: Date.now(), status: 'connected' } : d
    ));
    setSyncing(prev => ({ ...prev, [deviceId]: false }));
  };

  const handleDisconnect = (deviceId, name) => {
    if (!confirm(`Disconnect ${name}? You can reconnect anytime.`)) return;
    setDevices(prev => prev.map(d =>
      d.id === deviceId ? { ...d, status: 'disconnected' } : d
    ));
  };

  const handleRetry = (deviceId) => {
    setDevices(prev => prev.map(d =>
      d.id === deviceId ? { ...d, status: 'connected', lastSyncAt: Date.now(), last_error: null } : d
    ));
  };

  const handleNewDeviceConnected = (deviceData) => {
    const newDevice = normalizeDevice({ ...deviceData, id: `new-${Date.now()}` });
    setDevices(prev => [...prev, newDevice]);
    setConnectingCatalog(null);
    setActiveTab('connected');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <RefreshCw className="w-10 h-10 text-[rgb(197,158,80)] animate-spin" />
      </div>
    );
  }

  const connected = devices.filter(d => d.status === 'connected');
  const errors = devices.filter(d => d.status === 'error');
  const disconnected = devices.filter(d => d.status === 'disconnected');

  // Which catalog items are NOT yet connected?
  const connectedTypes = devices
    .filter(d => d.status === 'connected')
    .map(d => d.device_type);
  const availableCatalog = DEVICE_CATALOG.filter(c => !connectedTypes.includes(c.type));

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold soro-gold-text mb-1">Wellness Devices</h1>
            <p className="text-gray-400 text-sm">Connect your wearables to automatically import health & wellness metrics</p>
          </div>
          <Button
            onClick={() => setShowBluetooth(true)}
            className="h-12 px-5 font-bold text-base"
            style={{ background: 'rgb(59,130,246)', color: 'white', border: 'none', borderRadius: '0.75rem' }}
          >
            <Bluetooth className="w-5 h-5 mr-2" />
            Connect Wearable
          </Button>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Active', value: connected.length, icon: Wifi, color: 'text-green-400' },
            { label: 'Alerts', value: errors.length, icon: AlertCircle, color: 'text-red-400' },
            { label: 'Offline', value: disconnected.length, icon: WifiOff, color: 'text-yellow-400' },
            { label: 'Metrics', value: [...connected, ...devices].reduce((a, d) => a + (d.features?.length || 0), 0), icon: Activity, color: 'text-blue-400' },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="soro-card">
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500 mb-0.5">{label}</p>
                    <p className="text-2xl font-bold text-white">{value}</p>
                  </div>
                  <Icon className={`w-6 h-6 ${color}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[rgba(255,255,255,0.08)] pb-1">
          {['connected', 'catalog'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-4 py-2 rounded-t-lg text-sm font-semibold transition-all"
              style={{
                color: activeTab === tab ? 'rgb(197,158,80)' : 'rgba(255,255,255,0.5)',
                borderBottom: activeTab === tab ? '2px solid rgb(197,158,80)' : '2px solid transparent',
                background: 'transparent'
              }}
            >
              {tab === 'connected' ? `My Devices (${devices.length})` : `Add New Device`}
            </button>
          ))}
        </div>

        {/* ── MY DEVICES TAB ── */}
        {activeTab === 'connected' && (
          <div className="space-y-6">

            {/* Connected */}
            {connected.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-green-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                  <Wifi className="w-4 h-4" /> Active ({connected.length})
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {connected.map(device => {
                    const cat = getDeviceCatalogEntry(device.device_type);
                    const { Icon: BatIcon, color: batColor } = getBatteryInfo(device.battery_level);
                    return (
                      <Card key={device.id} className="soro-card">
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-3xl">{cat?.icon || '⌚'}</span>
                              <div>
                                <CardTitle className="text-base leading-tight">
                                  {device.device_name || device.name}
                                </CardTitle>
                                <CardDescription>{cat?.brand || device.device_type}</CardDescription>
                              </div>
                            </div>
                            <Badge className="bg-green-500/15 text-green-400 border-green-500/25 text-xs">
                              <Wifi className="w-3 h-3 mr-1" /> Live
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          {/* Battery & last sync */}
                          <div className="flex items-center gap-4 mb-3 text-xs text-gray-400">
                            {device.battery_level !== null && (
                              <div className="flex items-center gap-1">
                                <BatIcon className={`w-4 h-4 ${batColor}`} />
                                <span>{device.battery_level}%</span>
                              </div>
                            )}
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>Synced {formatLastSync(device.lastSyncAt)}</span>
                            </div>
                          </div>

                          {/* Metrics badges */}
                          <div className="flex flex-wrap gap-1.5 mb-4">
                            {(device.features || []).slice(0, 6).map(f => (
                              <span key={f} className="text-xs px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.05)] text-gray-300 border border-[rgba(255,255,255,0.08)]">
                                {METRIC_ICONS[f] || '•'} {f}
                              </span>
                            ))}
                            {device.features?.length > 6 && (
                              <span className="text-xs text-gray-500">+{device.features.length - 6} more</span>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleSync(device.id)}
                              disabled={syncing[device.id]}
                              className="flex-1 text-sm"
                              style={{ background: 'rgba(197,158,80,0.15)', border: '1px solid rgba(197,158,80,0.3)', color: 'rgb(197,158,80)' }}
                            >
                              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${syncing[device.id] ? 'animate-spin' : ''}`} />
                              {syncing[device.id] ? 'Syncing…' : 'Sync Now'}
                            </Button>
                            <Button onClick={() => setSelectedDevice(device)} variant="outline" size="sm">
                              <FileText className="w-4 h-4" />
                            </Button>
                            <Button onClick={() => handleDisconnect(device.id, device.device_name || device.name)} variant="outline" size="sm">
                              <Unlink className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Errors */}
            {errors.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-red-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" /> Needs Attention ({errors.length})
                </h2>
                <div className="space-y-3">
                  {errors.map(device => {
                    const cat = getDeviceCatalogEntry(device.device_type);
                    return (
                      <Card key={device.id} className="soro-card border-red-500/25">
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between flex-wrap gap-3">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{cat?.icon || '⌚'}</span>
                              <div>
                                <p className="font-semibold text-white">{device.device_name}</p>
                                <p className="text-xs text-red-400">{device.last_error || 'Connection error'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button onClick={() => handleRetry(device.id)} className="text-sm" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: 'rgb(239,68,68)' }}>
                                <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
                              </Button>
                              <Button onClick={() => {
                                const cat = getDeviceCatalogEntry(device.device_type);
                                if (cat) setConnectingCatalog(cat);
                              }} variant="outline" className="text-sm">
                                Reconnect
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Disconnected */}
            {disconnected.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-yellow-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                  <WifiOff className="w-4 h-4" /> Offline ({disconnected.length})
                </h2>
                <div className="space-y-3">
                  {disconnected.map(device => {
                    const cat = getDeviceCatalogEntry(device.device_type);
                    return (
                      <Card key={device.id} className="soro-card opacity-70">
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between flex-wrap gap-3">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl opacity-50">{cat?.icon || '⌚'}</span>
                              <div>
                                <p className="font-semibold text-white">{device.device_name || device.name}</p>
                                <p className="text-xs text-gray-500">Last seen: {formatLastSync(device.lastSyncAt)}</p>
                              </div>
                            </div>
                            <Button
                              onClick={() => {
                                const cat = getDeviceCatalogEntry(device.device_type);
                                if (cat) setConnectingCatalog(cat);
                              }}
                              variant="outline"
                              className="text-sm"
                            >
                              <LinkIcon className="w-3.5 h-3.5 mr-1.5" /> Reconnect
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {devices.length === 0 && (
              <div className="text-center py-16">
                <Watch className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 font-semibold mb-2">No devices connected yet</p>
                <p className="text-gray-600 text-sm mb-4">Connect a wearable to start importing your wellness metrics automatically</p>
                <Button onClick={() => setActiveTab('catalog')} style={{ background: 'rgb(197,158,80)', color: 'rgb(10,14,39)', fontWeight: 700 }}>
                  <Plus className="w-4 h-4 mr-2" /> Add Your First Device
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ── CATALOG TAB ── */}
        {activeTab === 'catalog' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-400">
              Choose a platform to connect. Your health data will be imported automatically once paired.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DEVICE_CATALOG.map(entry => {
                const alreadyConnected = connectedTypes.includes(entry.type);
                return (
                  <button
                    key={entry.type}
                    onClick={() => !alreadyConnected && setConnectingCatalog(entry)}
                    disabled={alreadyConnected}
                    className="text-left p-4 rounded-2xl border transition-all"
                    style={{
                      background: alreadyConnected ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.03)',
                      border: alreadyConnected ? '1.5px solid rgba(34,197,94,0.25)' : '1.5px solid rgba(255,255,255,0.08)',
                      cursor: alreadyConnected ? 'default' : 'pointer',
                      opacity: alreadyConnected ? 0.7 : 1,
                    }}
                    onMouseEnter={e => { if (!alreadyConnected) e.currentTarget.style.border = '1.5px solid rgba(197,158,80,0.4)'; }}
                    onMouseLeave={e => { if (!alreadyConnected) e.currentTarget.style.border = '1.5px solid rgba(255,255,255,0.08)'; }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-3xl">{entry.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="font-semibold text-white">{entry.name}</p>
                          {alreadyConnected && (
                            <Badge className="bg-green-500/15 text-green-400 border-green-500/25 text-xs py-0">
                              <CheckCircle2 className="w-3 h-3 mr-1" /> Connected
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 mb-2">{entry.subtitle}</p>
                        <p className="text-xs text-gray-500 line-clamp-2 mb-2">{entry.description}</p>
                        <div className="flex flex-wrap gap-1">
                          {entry.metrics.slice(0, 4).map(m => (
                            <span key={m} className="text-[10px] px-1.5 py-0.5 rounded-full bg-[rgba(255,255,255,0.05)] text-gray-400">
                              {METRIC_ICONS[m] || '•'} {m}
                            </span>
                          ))}
                          {entry.metrics.length > 4 && (
                            <span className="text-[10px] text-gray-600">+{entry.metrics.length - 4}</span>
                          )}
                        </div>
                      </div>
                      {!alreadyConnected && (
                        <Plus className="w-5 h-5 text-[rgb(197,158,80)] flex-shrink-0 mt-1" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <Alert className="border-blue-500/20 bg-blue-500/05 mt-4">
              <Zap className="w-4 h-4 text-blue-400" />
              <AlertDescription className="text-sm text-gray-300">
                <strong className="text-blue-300">Auto-import enabled:</strong> Once connected, your wellness metrics sync automatically every 15 minutes. Data is stored privately and only accessible to you.
              </AlertDescription>
            </Alert>
          </div>
        )}

      </div>

      {/* Device Detail Modal */}
      {selectedDevice && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-[rgb(13,18,48)] rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-[rgba(212,175,55,0.2)]">
            <div className="sticky top-0 bg-[rgb(13,18,48)] border-b border-[rgba(255,255,255,0.08)] p-5 flex items-center justify-between">
              <h2 className="text-xl font-bold soro-gold-text">{selectedDevice.device_name || selectedDevice.name}</h2>
              <Button onClick={() => setSelectedDevice(null)} variant="ghost" size="sm">✕</Button>
            </div>
            <div className="p-5 space-y-5">
              <SyncHistoryLog deviceId={selectedDevice.id} deviceName={selectedDevice.device_name || selectedDevice.name} />
              <TroubleshootingGuide deviceType={selectedDevice.device_type || selectedDevice.type} />
            </div>
          </div>
        </div>
      )}

      {/* New Device Connect Modal */}
      {connectingCatalog && (
        <DeviceConnectModal
          device={connectingCatalog}
          onConnect={handleNewDeviceConnected}
          onClose={() => setConnectingCatalog(null)}
        />
      )}

      {/* Bluetooth Pairing Modal */}
      {showBluetooth && (
        <BluetoothPairing
          onDeviceConnected={(record) => {
            loadDevices();
            setShowBluetooth(false);
          }}
          onClose={() => setShowBluetooth(false)}
        />
      )}
    </div>
  );
}