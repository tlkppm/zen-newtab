// Service Worker for handling APIs not available in new tab page context

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Search suggestions
  if (request.type === 'GET_SUGGESTIONS') {
    const { query, engine } = request;
    console.log('[BG] GET_SUGGESTIONS:', query, engine);
    if (!query) {
      sendResponse({ suggestions: [] });
      return false;
    }
    
    let url = '';
    switch (engine) {
      case 'bing':
        url = `https://api.bing.com/osjson.aspx?query=${encodeURIComponent(query)}`;
        break;
      case 'baidu':
        url = `https://www.baidu.com/sugrec?prod=pc&wd=${encodeURIComponent(query)}`;
        break;
      case 'google':
      default:
        url = `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(query)}`;
        break;
    }
    
    console.log('[BG] Fetching:', url);
    fetch(url)
      .then(res => {
        console.log('[BG] Response status:', res.status);
        return engine === 'baidu' ? res.json() : res.text();
      })
      .then(data => {
        console.log('[BG] Raw data:', data);
        let suggestions = [];
        if (engine === 'baidu') {
          if (data.g && Array.isArray(data.g)) {
            suggestions = data.g.map(item => item.q);
          }
        } else {
          const parsed = typeof data === 'string' ? JSON.parse(data) : data;
          suggestions = parsed[1] || [];
        }
        console.log('[BG] Parsed suggestions:', suggestions);
        sendResponse({ suggestions: suggestions.slice(0, 8) });
      })
      .catch((err) => {
        console.error('[BG] Fetch error:', err);
        sendResponse({ suggestions: [] });
      });
    return true;
  }

  // Extension management
  if (request.type === 'GET_EXTENSIONS') {
    chrome.management.getAll((extensions) => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ extensions: extensions || [] });
      }
    });
    return true;
  }
  
  if (request.type === 'SET_EXTENSION_ENABLED') {
    chrome.management.setEnabled(request.id, request.enabled, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true });
      }
    });
    return true;
  }
  
  if (request.type === 'UNINSTALL_EXTENSION') {
    chrome.management.get(request.id, (extInfo) => {
      const extName = extInfo?.name || 'Extension';
      const extIcon = extInfo?.icons?.[extInfo.icons.length - 1]?.url || 'icon48.png';
      
      chrome.management.uninstall(request.id, { showConfirmDialog: true }, () => {
        if (chrome.runtime.lastError) {
          sendResponse({ error: chrome.runtime.lastError.message });
        } else {
          chrome.management.get(request.id, (info) => {
            if (chrome.runtime.lastError) {
              chrome.notifications.create(`uninstall-${request.id}`, {
                type: 'basic',
                iconUrl: extIcon,
                title: '扩展已卸载',
                message: `${extName} 已成功卸载`,
                priority: 1
              });
            }
            sendResponse({ success: true });
          });
        }
      });
    });
    return true;
  }
  
  if (request.type === 'GET_SELF_ID') {
    sendResponse({ id: chrome.runtime.id });
    return false;
  }
  
  if (request.type === 'GET_IP_LOCATION') {
    (async () => {
      const fetchJson = async (url, ms = 4500) => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), ms);
        try {
          const res = await fetch(url, { signal: ctrl.signal });
          if (!res.ok) return null;
          return await res.json();
        } catch {
          return null;
        } finally {
          clearTimeout(timer);
        }
      };

      const uapis = await fetchJson('https://uapis.cn/api/v1/network/myip');
      if (uapis && Number.isFinite(Number(uapis.latitude)) && Number.isFinite(Number(uapis.longitude))) {
        const parts = typeof uapis.region === 'string' ? uapis.region.split(/\s+/) : [];
        sendResponse({
          success: true,
          data: {
            lat: Number(uapis.latitude),
            lon: Number(uapis.longitude),
            province: parts[1] || '',
            city: parts[2] || '',
            district: parts[3] || '',
            isChina: parts[0] === '中国'
          }
        });
        return;
      }

      const ip9 = await fetchJson('https://ip9.com.cn/get');
      if (ip9?.data && Number.isFinite(Number(ip9.data.lat)) && Number.isFinite(Number(ip9.data.lng))) {
        sendResponse({
          success: true,
          data: {
            lat: Number(ip9.data.lat),
            lon: Number(ip9.data.lng),
            province: ip9.data.prov || '',
            city: ip9.data.city || '',
            district: ip9.data.area || '',
            isChina: String(ip9.data.country_code || '').toLowerCase() === 'cn'
          }
        });
        return;
      }

      const bili = await fetchJson('https://api.live.bilibili.com/xlive/web-room/v1/index/getIpInfo');
      if (bili?.data && Number.isFinite(Number(bili.data.latitude)) && Number.isFinite(Number(bili.data.longitude))) {
        sendResponse({
          success: true,
          data: {
            lat: Number(bili.data.latitude),
            lon: Number(bili.data.longitude),
            province: bili.data.province || '',
            city: bili.data.city || '',
            district: '',
            isChina: bili.data.country === '中国'
          }
        });
        return;
      }

      sendResponse({ success: false });
    })();
    return true;
  }

  // Check for updates
  if (request.type === 'CHECK_UPDATE') {
    const currentVersion = chrome.runtime.getManifest().version;
    const repoUrl = 'https://github.com/tlkppm/zen-newtab';
    const defaultDownloadUrl = `${repoUrl}/releases/latest/download/zen-newtab.zip`;

    const fetchWithTimeout = async (url, opts = {}, ms = 7000) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), ms);
      try {
        return await fetch(url, { ...opts, signal: ctrl.signal });
      } finally {
        clearTimeout(timer);
      }
    };

    const normalizeVersion = (v) => String(v || '').trim().replace(/^v/i, '');

    (async () => {
      let lastError = '无法连接更新服务器';

      try {
        const res = await fetchWithTimeout('https://api.github.com/repos/tlkppm/zen-newtab/releases/latest', {
          headers: { Accept: 'application/vnd.github+json' },
          cache: 'no-store'
        });
        if (res.ok) {
          const data = await res.json();
          const latestVersion = normalizeVersion(data.tag_name);
          if (latestVersion) {
            const zipAsset = Array.isArray(data.assets)
              ? data.assets.find((a) => typeof a.name === 'string' && a.name.endsWith('.zip'))
              : null;
            sendResponse({
              hasUpdate: compareVersions(latestVersion, currentVersion) > 0,
              currentVersion,
              latestVersion,
              releaseUrl: data.html_url || `${repoUrl}/releases/tag/v${latestVersion}`,
              downloadUrl: zipAsset?.browser_download_url || defaultDownloadUrl,
              releaseNotes: data.body || '',
              publishedAt: data.published_at || '',
              source: 'github-api'
            });
            return;
          }
        } else if (res.status === 403) {
          lastError = 'GitHub API 请求受限，正在切换备用源';
        } else {
          lastError = `GitHub API HTTP ${res.status}`;
        }
      } catch (err) {
        lastError = err?.message || 'GitHub API 请求超时';
      }

      try {
        const res = await fetchWithTimeout(
          `https://cdn.jsdelivr.net/gh/tlkppm/zen-newtab@main/public/manifest.json?t=${Date.now()}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const manifest = await res.json();
          const latestVersion = normalizeVersion(manifest.version);
          if (latestVersion) {
            sendResponse({
              hasUpdate: compareVersions(latestVersion, currentVersion) > 0,
              currentVersion,
              latestVersion,
              releaseUrl: `${repoUrl}/releases/tag/v${latestVersion}`,
              downloadUrl: defaultDownloadUrl,
              releaseNotes: '',
              publishedAt: '',
              source: 'jsdelivr'
            });
            return;
          }
        }
      } catch (err) {
        lastError = err?.message || lastError;
      }

      try {
        const res = await fetchWithTimeout(
          `https://tlkppm.github.io/zen-newtab/updates.xml?t=${Date.now()}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const xml = await res.text();
          const versionMatch = xml.match(/version=['"]([^'"]+)['"]/i);
          const codebaseMatch = xml.match(/codebase=['"]([^'"]+)['"]/i);
          const latestVersion = normalizeVersion(versionMatch?.[1]);
          if (latestVersion) {
            sendResponse({
              hasUpdate: compareVersions(latestVersion, currentVersion) > 0,
              currentVersion,
              latestVersion,
              releaseUrl: `${repoUrl}/releases/tag/v${latestVersion}`,
              downloadUrl: codebaseMatch?.[1] || defaultDownloadUrl,
              releaseNotes: '',
              publishedAt: '',
              source: 'updates-xml'
            });
            return;
          }
        }
      } catch (err) {
        lastError = err?.message || lastError;
      }

      sendResponse({
        hasUpdate: false,
        currentVersion,
        latestVersion: currentVersion,
        releaseUrl: `${repoUrl}/releases/latest`,
        downloadUrl: defaultDownloadUrl,
        releaseNotes: '',
        publishedAt: '',
        error: lastError
      });
    })();
    return true;
  }
  
  if (request.type === 'DEEPSEEK_CHAT') {
    const { question, system } = request;
    const url = 'https://yunzhiapi.cn/API/depsek3.2.php';
    
    const formData = new URLSearchParams();
    formData.append('question', question);
    formData.append('type', 'text');
    if (system) {
      formData.append('system', system);
    }
    
    (async () => {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formData.toString()
        });
        const text = await res.text();
        sendResponse({ success: true, data: { result: text } });
      } catch (err) {
        console.error('[BG] DEEPSEEK_CHAT error:', err);
        sendResponse({ success: false, error: err.message || 'Request failed' });
      }
    })();
    return true;
  }

  if (request.type === 'WEB_SEARCH') {
    const query = request.query;
    const encodedQuery = encodeURIComponent(query);
    
    fetch(`https://html.duckduckgo.com/html/?q=${encodedQuery}`, {
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html',
        'Accept-Language': 'zh-CN,zh;q=0.9'
      }
    })
      .then(res => res.text())
      .then(html => {
        const results = [];
        
        const resultRegex = /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g;
        const snippetRegex = /<a[^>]*class="result__snippet"[^>]*>([^<]*(?:<[^>]*>[^<]*)*)<\/a>/g;
        
        const links = [];
        let match;
        while ((match = resultRegex.exec(html)) !== null && links.length < 5) {
          let url = match[1];
          if (url.startsWith('//duckduckgo.com/l/?')) {
            const uddgMatch = url.match(/uddg=([^&]+)/);
            if (uddgMatch) url = decodeURIComponent(uddgMatch[1]);
          }
          if (url.startsWith('http') && !url.includes('duckduckgo.com')) {
            links.push({ url, title: match[2].trim() });
          }
        }
        
        const snippets = [];
        while ((match = snippetRegex.exec(html)) !== null && snippets.length < 5) {
          snippets.push(match[1].replace(/<[^>]+>/g, '').trim().slice(0, 150));
        }
        
        for (let i = 0; i < links.length; i++) {
          results.push({
            title: links[i].title,
            url: links[i].url,
            snippet: snippets[i] || ''
          });
        }
        
        if (results.length === 0) {
          results.push({
            title: `未找到结果，请尝试其他关键词`,
            url: `https://www.bing.com/search?q=${encodedQuery}`,
            snippet: `搜索: ${query}`
          });
        }
        
        console.log('[BG] WEB_SEARCH results:', results);
        sendResponse({ results });
      })
      .catch(err => {
        console.error('[BG] WEB_SEARCH error:', err);
        sendResponse({ 
          results: [{
            title: `搜索失败: ${query}`,
            url: `https://www.bing.com/search?q=${encodedQuery}`,
            snippet: `错误: ${err.message}`
          }]
        });
      });
    return true;
  }

  if (request.type === 'OPEN_NEWTAB') {
    chrome.tabs.create({ url: 'chrome://newtab' });
    return false;
  }

  if (request.type === 'FLOATING_BALL_AI') {
    const { question, system } = request;
    
    chrome.storage.local.get(['aiConfig'], async (data) => {
      const config = data?.aiConfig;
      if (config?.apiKey && config?.apiEndpoint) {
        try {
          const headers = { 'Content-Type': 'application/json' };
          if (config.provider === 'claude') {
            headers['x-api-key'] = config.apiKey;
            headers['anthropic-version'] = '2023-06-01';
          } else {
            headers['Authorization'] = config.apiKey.startsWith('Bearer ') 
              ? config.apiKey : `Bearer ${config.apiKey}`;
          }

          const isResponsesAPI = config.apiEndpoint.includes('/responses');
          const isAnthropic = config.provider === 'claude';
          
          let body;
          if (isAnthropic) {
            body = JSON.stringify({
              model: config.model || 'claude-3-5-sonnet-20241022',
              messages: [{ role: 'user', content: question }],
              system: system || undefined,
              max_tokens: config.maxTokens || 4096
            });
          } else if (isResponsesAPI) {
            body = JSON.stringify({
              model: config.model || 'gpt-4o-mini',
              input: [{ role: 'user', content: question }],
              stream: true,
              ...(system ? { instructions: system } : {})
            });
          } else {
            const messages = [];
            if (system) messages.push({ role: 'system', content: system });
            messages.push({ role: 'user', content: question });
            body = JSON.stringify({
              model: config.model || 'deepseek-chat',
              messages,
              max_tokens: config.maxTokens || 4096,
              stream: true
            });
          }

          const res = await fetch(config.apiEndpoint, { method: 'POST', headers, body });
          if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
          
          const ct = res.headers.get('content-type') || '';
          let content = '';
          
          if (ct.includes('text/event-stream') || ct.includes('text/plain')) {
            const text = await res.text();
            for (const line of text.split('\n')) {
              const t = line.trim();
              if (!t || t === 'data: [DONE]' || !t.startsWith('data:')) continue;
              try {
                const j = JSON.parse(t.slice(5).trim());
                if (j.choices?.[0]?.delta?.content) content += j.choices[0].delta.content;
                else if (j.type === 'response.output_text.delta' && j.delta) content += j.delta;
                else if (j.type === 'content_block_delta' && j.delta?.text) content += j.delta.text;
              } catch {}
            }
          } else {
            const text = await res.text();
            if (text.startsWith('data:')) {
              for (const line of text.split('\n')) {
                const t = line.trim();
                if (!t || t === 'data: [DONE]' || !t.startsWith('data:')) continue;
                try {
                  const j = JSON.parse(t.slice(5).trim());
                  if (j.choices?.[0]?.delta?.content) content += j.choices[0].delta.content;
                  else if (j.type === 'response.output_text.delta' && j.delta) content += j.delta;
                } catch {}
              }
            } else {
              try {
                const json = JSON.parse(text);
                if (json.output && Array.isArray(json.output)) {
                  for (const item of json.output) {
                    if (item.type === 'message' && Array.isArray(item.content)) {
                      content += item.content.filter(c => c.type === 'output_text').map(c => c.text).join('');
                    }
                  }
                  if (!content) content = json.output_text || '';
                }
                if (!content && json.choices?.[0]) {
                  const msg = json.choices[0].message || json.choices[0].delta || {};
                  content = msg.content ?? msg.reasoning_content ?? json.choices[0].text ?? '';
                }
                if (!content && json.content?.[0]?.text) content = json.content[0].text;
                if (!content && json.result) content = json.result;
              } catch { content = text; }
            }
          }
          
          sendResponse({ success: true, data: content || '' });
        } catch (err) {
          console.error('[BG] FLOATING_BALL_AI custom error:', err);
          sendResponse({ success: false, error: '自定义 API 请求失败: ' + err.message });
        }
      } else {
        try {
          const formData = new URLSearchParams();
          formData.append('question', question);
          formData.append('type', 'text');
          if (system) formData.append('system', system);
          
          const res = await fetch('https://yunzhiapi.cn/API/depsek3.2.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString()
          });
          const text = await res.text();
          let content = text;
          try {
            const json = JSON.parse(text);
            content = json.result || json.response || json.content || text;
          } catch {}
          sendResponse({ success: true, data: content });
        } catch (err) {
          console.error('[BG] FLOATING_BALL_AI free error:', err);
          sendResponse({ success: false, error: err.message });
        }
      }
    });
    return true;
  }

  if (request.type === 'FETCH_URL') {
    fetch(request.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
      },
      mode: 'cors',
      credentials: 'omit'
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then(html => {
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        const title = titleMatch ? titleMatch[1].trim().replace(/&[^;]+;/g, '') : '';
        
        const metaDesc = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
        const description = metaDesc ? metaDesc[1].trim() : '';
        
        let content = html
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/<style[\s\S]*?<\/style>/gi, '')
          .replace(/<nav[\s\S]*?<\/nav>/gi, '')
          .replace(/<header[\s\S]*?<\/header>/gi, '')
          .replace(/<footer[\s\S]*?<\/footer>/gi, '')
          .replace(/<aside[\s\S]*?<\/aside>/gi, '')
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&[^;]+;/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 8000);
        
        sendResponse({ 
          success: true, 
          content: `标题: ${title}\n${description ? `描述: ${description}\n` : ''}\n内容:\n${content}` 
        });
      })
      .catch(err => {
        console.error('[BG] FETCH_URL error:', err);
        sendResponse({ 
          success: false, 
          content: `无法获取 ${request.url} 的内容。\n错误: ${err.message}\n\n请直接访问链接查看。`,
          error: err.message 
        });
      });
    return true;
  }
  
  return false;
});

// Version comparison helper
function compareVersions(v1, v2) {
  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);
  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;
    if (p1 > p2) return 1;
    if (p1 < p2) return -1;
  }
  return 0;
}

// Floating ball: inject into existing tabs on install/update
chrome.runtime.onInstalled?.addListener(() => {
  chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] }, (tabs) => {
    for (const tab of tabs || []) {
      if (tab.id && !tab.url?.startsWith('chrome') && !tab.url?.startsWith('edge')) {
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['floating-ball.js']
        }).catch(() => {});
      }
    }
  });
});

// Floating ball: also inject on tab navigation for robustness
chrome.tabs.onUpdated?.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && 
      (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
    chrome.storage.local.get(['floatingBallEnabled'], (data) => {
      if (data?.floatingBallEnabled === false) return;
      chrome.scripting.executeScript({
        target: { tabId },
        files: ['floating-ball.js']
      }).catch(() => {});
    });
  }
});

// Download completion notification
chrome.downloads?.onChanged?.addListener((delta) => {
  if (delta.state?.current === 'complete') {
    chrome.downloads.search({ id: delta.id }, (results) => {
      if (results && results.length > 0) {
        const item = results[0];
        const filename = item.filename.split(/[/\\]/).pop() || 'Unknown file';
        
        // Use extension icon (Downloads API doesn't provide app icons)
        const iconUrl = chrome.runtime.getURL('icon128.png');
        
        chrome.notifications.create(`download-${delta.id}`, {
          type: 'basic',
          iconUrl: iconUrl,
          title: '下载完成',
          message: filename,
          priority: 1
        });
      }
    });
  }
});
