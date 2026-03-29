import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, RefreshCw, Play, ChevronDown, ChevronRight, CheckCircle, XCircle, Loader2, Server, Zap } from "lucide-react";

export default function MCPManager() {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', server_url: '', api_key: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [expandedServer, setExpandedServer] = useState(null);
  const [pingStatus, setPingStatus] = useState({});
  const [testResult, setTestResult] = useState(null);
  const [testTool, setTestTool] = useState({ server_id: '', tool_name: '', args: '{}' });

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const data = await base44.entities.MCPServerConfig.list();
    setServers(data);
    setLoading(false);
  };

  const save = async () => {
    if (!form.name || !form.server_url) return alert('Name and URL are required');
    setSaving(true);
    await base44.entities.MCPServerConfig.create({ ...form, is_active: true });
    setForm({ name: '', server_url: '', api_key: '', description: '' });
    setShowForm(false);
    await load();
    setSaving(false);
  };

  const remove = async (id) => {
    if (!confirm('Remove this MCP server?')) return;
    await base44.entities.MCPServerConfig.delete(id);
    await load();
  };

  const toggleActive = async (server) => {
    await base44.entities.MCPServerConfig.update(server.id, { is_active: !server.is_active });
    await load();
  };

  const pingServer = async (server) => {
    setPingStatus(p => ({ ...p, [server.id]: 'loading' }));
    const res = await base44.functions.invoke('mcpToolCaller', { action: 'list_tools', server_id: server.id });
    if (res.data?.tools) {
      setPingStatus(p => ({ ...p, [server.id]: 'ok' }));
      setExpandedServer(server.id);
      await load(); // refresh cached tools
    } else {
      setPingStatus(p => ({ ...p, [server.id]: 'error' }));
    }
  };

  const callTool = async () => {
    if (!testTool.server_id || !testTool.tool_name) return;
    setTestResult('loading');
    let args = {};
    try { args = JSON.parse(testTool.args); } catch { return alert('Invalid JSON arguments'); }
    const res = await base44.functions.invoke('mcpToolCaller', {
      action: 'call_tool',
      server_id: testTool.server_id,
      tool_name: testTool.tool_name,
      arguments: args
    });
    setTestResult(res.data);
  };

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'rgb(212,175,55)' }}>MCP Tool Servers</h1>
          <p className="text-gray-400 text-sm mt-1">Connect SORO agents to external Model Context Protocol tools</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
          style={{ background: 'rgba(212,175,55,0.15)', border: '1.5px solid rgba(212,175,55,0.4)' }}
        >
          <Plus className="w-4 h-4" /> Add Server
        </button>
      </div>

      {/* Add Server Form */}
      {showForm && (
        <div className="rounded-2xl p-5 space-y-4" style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(212,175,55,0.3)' }}>
          <h2 className="font-semibold text-white">New MCP Server</h2>
          {[
            { key: 'name', label: 'Display Name', placeholder: 'e.g. Brave Search MCP' },
            { key: 'server_url', label: 'Server URL', placeholder: 'https://mcp.example.com/rpc' },
            { key: 'api_key', label: 'API Key (optional)', placeholder: 'Bearer token or API key' },
            { key: 'description', label: 'Description', placeholder: 'What tools does this server provide?' },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="text-xs text-gray-400 mb-1 block">{label}</label>
              <input
                value={form[key]}
                onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                placeholder={placeholder}
                className="w-full px-3 py-2 rounded-lg text-sm text-white"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', outline: 'none' }}
              />
            </div>
          ))}
          <div className="flex gap-3">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-sm text-gray-400" style={{ border: '1px solid rgba(255,255,255,0.12)' }}>Cancel</button>
            <button onClick={save} disabled={saving} className="px-4 py-2 rounded-lg text-sm font-semibold text-white flex items-center gap-2" style={{ background: 'rgba(212,175,55,0.2)', border: '1.5px solid rgba(212,175,55,0.5)' }}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Server
            </button>
          </div>
        </div>
      )}

      {/* Server List */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading servers…</div>
      ) : servers.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <Server className="w-12 h-12 mx-auto text-gray-600" />
          <p className="text-gray-400">No MCP servers configured yet</p>
          <p className="text-xs text-gray-600">Add a server to let SORO agents use external tools like web search, database queries, APIs, and more.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {servers.map(server => {
            const status = pingStatus[server.id];
            const isExpanded = expandedServer === server.id;
            return (
              <div key={server.id} className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)', border: `1.5px solid ${server.is_active ? 'rgba(212,175,55,0.25)' : 'rgba(255,255,255,0.1)'}` }}>
                <div className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: server.is_active ? 'rgba(212,175,55,0.15)' : 'rgba(255,255,255,0.05)' }}>
                    <Server className="w-5 h-5" style={{ color: server.is_active ? 'rgb(212,175,55)' : 'gray' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-sm">{server.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${server.is_active ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-500'}`}>
                        {server.is_active ? 'Active' : 'Disabled'}
                      </span>
                      {server.available_tools?.length > 0 && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400">{server.available_tools.length} tools</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate">{server.server_url}</p>
                    {server.description && <p className="text-xs text-gray-400 mt-0.5">{server.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => pingServer(server)} title="Test connection & list tools"
                      className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)' }}>
                      {status === 'loading' ? <Loader2 className="w-4 h-4 text-blue-400 animate-spin" /> :
                        status === 'ok' ? <CheckCircle className="w-4 h-4 text-green-400" /> :
                        status === 'error' ? <XCircle className="w-4 h-4 text-red-400" /> :
                        <RefreshCw className="w-4 h-4 text-blue-400" />}
                    </button>
                    <button onClick={() => toggleActive(server)} title={server.is_active ? 'Disable' : 'Enable'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-xs" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}>
                      {server.is_active ? '⏸' : '▶'}
                    </button>
                    <button onClick={() => setExpandedServer(isExpanded ? null : server.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}>
                      {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
                    </button>
                    <button onClick={() => remove(server.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)' }}>
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                </div>

                {/* Tools list */}
                {isExpanded && server.available_tools?.length > 0 && (
                  <div className="border-t border-white/10 p-4 space-y-2">
                    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-3">Available Tools</p>
                    {server.available_tools.map((tool, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
                        <Zap className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-white">{tool.name}</p>
                          {tool.description && <p className="text-xs text-gray-400 mt-0.5">{tool.description}</p>}
                        </div>
                        <button
                          onClick={() => setTestTool({ server_id: server.id, tool_name: tool.name, args: '{}' })}
                          className="text-xs px-3 py-1 rounded-lg text-blue-300 flex-shrink-0"
                          style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)' }}
                        >Test</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tool Tester */}
      {testTool.server_id && (
        <div className="rounded-2xl p-5 space-y-4" style={{ background: 'rgba(59,130,246,0.06)', border: '1.5px solid rgba(59,130,246,0.3)' }}>
          <h2 className="font-semibold text-white flex items-center gap-2"><Play className="w-4 h-4 text-blue-400" /> Test Tool Call</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Server</label>
              <select
                value={testTool.server_id}
                onChange={e => setTestTool(t => ({ ...t, server_id: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm text-white"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}
              >
                {servers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Tool Name</label>
              <input
                value={testTool.tool_name}
                onChange={e => setTestTool(t => ({ ...t, tool_name: e.target.value }))}
                placeholder="tool_name"
                className="w-full px-3 py-2 rounded-lg text-sm text-white"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', outline: 'none' }}
              />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Arguments (JSON)</label>
            <textarea
              value={testTool.args}
              onChange={e => setTestTool(t => ({ ...t, args: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 rounded-lg text-sm text-white font-mono"
              style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', outline: 'none', resize: 'vertical' }}
            />
          </div>
          <div className="flex gap-3 items-center">
            <button onClick={callTool} disabled={testResult === 'loading'}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white"
              style={{ background: 'rgba(59,130,246,0.2)', border: '1.5px solid rgba(59,130,246,0.5)' }}>
              {testResult === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Run Tool
            </button>
            <button onClick={() => { setTestTool({ server_id: '', tool_name: '', args: '{}' }); setTestResult(null); }}
              className="text-sm text-gray-500 hover:text-gray-300">Cancel</button>
          </div>
          {testResult && testResult !== 'loading' && (
            <div className="rounded-xl p-4" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <p className="text-xs text-gray-500 mb-2 font-semibold">RESULT</p>
              <pre className="text-xs text-green-300 whitespace-pre-wrap overflow-auto max-h-64">{JSON.stringify(testResult, null, 2)}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}