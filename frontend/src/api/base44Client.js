/**
 * Base44 Compatibility Shim
 * Routes all Base44 SDK calls to our FastAPI backend
 */

const API_URL = process.env.REACT_APP_BACKEND_URL;

const apiFetch = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw Object.assign(new Error(err.detail || 'API error'), { status: res.status, data: err });
  }
  return res.json();
};

function makeEntityProxy(entityName) {
  const base = `${API_URL}/api/entities/${entityName}`;
  return {
    async list(sortField, limit) {
      const params = new URLSearchParams();
      if (sortField) params.set('sort', sortField);
      if (limit) params.set('limit', String(limit));
      return apiFetch(`${base}?${params}`);
    },
    async get(id) {
      return apiFetch(`${base}/${id}`);
    },
    async create(data) {
      return apiFetch(base, { method: 'POST', body: JSON.stringify(data) });
    },
    async update(id, data) {
      return apiFetch(`${base}/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
    async delete(id) {
      return apiFetch(`${base}/${id}`, { method: 'DELETE' });
    },
    async filter(query) {
      const params = new URLSearchParams();
      Object.entries(query).forEach(([k, v]) => {
        if (v !== undefined && v !== null) params.set(k, String(v));
      });
      return apiFetch(`${base}?${params}`);
    },
    // Real-time subscription via polling (replaces Base44 WebSocket subscriptions)
    subscribe(callback) {
      let lastCount = 0;
      let active = true;
      const poll = async () => {
        while (active) {
          try {
            const docs = await apiFetch(`${base}?limit=20&sort=-created_date`);
            if (docs.length !== lastCount) {
              lastCount = docs.length;
              callback({ type: 'update', data: docs });
            }
          } catch (e) { /* silent */ }
          await new Promise(r => setTimeout(r, 3000));
        }
      };
      poll();
      return () => { active = false; };
    },
  };
}

// Lazy proxy for entities — base44.entities.AnyName works automatically
const entities = new Proxy({}, {
  get(target, prop) {
    if (typeof prop !== 'string') return undefined;
    if (!(prop in target)) target[prop] = makeEntityProxy(prop);
    return target[prop];
  },
});

// Auth — returns the system admin user. No login required for single-user deployment.
const auth = {
  async me() {
    return {
      id: 'user_admin',
      email: 'admin@soroguardian.com',
      full_name: '',         // populated from MedicalProfile, not hardcoded
      role: 'admin',
    };
  },
  async isAuthenticated() {
    return true;
  },
  async updateMe(data) {
    return { id: 'user_admin', email: 'admin@soroguardian.com', full_name: '', role: 'admin', ...data };
  },
  logout(returnUrl) {
    console.log('Logout called');
  },
  redirectToLogin(returnUrl) {
    console.log('Redirect to login — skipped');
  },
};

// Integrations
const Core = {
  async InvokeLLM({ prompt, model, systemPrompt, temperature, jsonResponseFormat, inputImageUrl } = {}) {
    const data = await apiFetch(`${API_URL}/api/integrations/llm`, {
      method: 'POST',
      body: JSON.stringify({ prompt, model, systemPrompt, temperature, jsonResponseFormat, inputImageUrl }),
    });
    return data.result ?? data;
  },
  async SendEmail({ to, subject, body }) {
    return apiFetch(`${API_URL}/api/integrations/email`, {
      method: 'POST',
      body: JSON.stringify({ to, subject, body }),
    });
  },
  async SendSMS({ to, body }) {
    return apiFetch(`${API_URL}/api/integrations/sms`, {
      method: 'POST',
      body: JSON.stringify({ to, body }),
    });
  },
  async UploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_URL}/api/integrations/upload`, { method: 'POST', body: formData });
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  },
  async GenerateImage({ prompt }) {
    return apiFetch(`${API_URL}/api/integrations/generate-image`, {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    });
  },
  async ExtractDataFromUploadedFile({ fileUrl, prompt }) {
    return apiFetch(`${API_URL}/api/integrations/extract-data`, {
      method: 'POST',
      body: JSON.stringify({ fileUrl, prompt }),
    });
  },
};

const integrations = { Core };

// Agents — Poohbah, SORO, Nelson etc.
const agents = {
  async createConversation({ agent_name, metadata } = {}) {
    return apiFetch(`${API_URL}/api/agents/conversations`, {
      method: 'POST',
      body: JSON.stringify({ agent_name, metadata }),
    });
  },
  async addMessage(conv, message) {
    return apiFetch(`${API_URL}/api/agents/conversations/${conv.id}/messages`, {
      method: 'POST',
      body: JSON.stringify(message),
    });
  },
  subscribeToConversation(convId, callback) {
    let active = true;
    const poll = async () => {
      while (active) {
        try {
          const data = await apiFetch(`${API_URL}/api/agents/conversations/${convId}`);
          callback(data);
        } catch (e) {
          console.error('Agent subscription error:', e);
        }
        await new Promise(r => setTimeout(r, 2000));
      }
    };
    poll();
    return () => { active = false; };
  },
};

export const base44 = { entities, auth, integrations, agents };
