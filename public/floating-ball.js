// 浮游球 Content Script - 在其他页面注入悬浮球
(function() {
  'use strict';

  if (window.__zenFloatingBallLoaded) return;
  window.__zenFloatingBallLoaded = true;

  const BALL_SIZE = 40;
  const BALL_MARGIN = 12;
  let isDragging = false;
  let startY = 0;
  let ballY = 0;
  let expanded = false;
  let isTranslated = false;

  function createBall() {
    const ball = document.createElement('div');
    ball.id = 'zen-floating-ball';
    ball.innerHTML = `
      <style>
        #zen-floating-ball {
          position: fixed;
          right: ${BALL_MARGIN}px;
          top: 50%;
          transform: translateY(-50%);
          z-index: 2147483647;
          width: ${BALL_SIZE}px;
          height: ${BALL_SIZE}px;
          border-radius: 12px;
          background: rgba(24,24,27,0.85);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.08);
          box-shadow: 0 2px 12px rgba(0,0,0,0.3);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s, box-shadow 0.2s, opacity 0.2s, border-color 0.2s;
          user-select: none;
          opacity: 0.6;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        #zen-floating-ball:hover {
          opacity: 1;
          border-color: rgba(255,255,255,0.15);
          box-shadow: 0 4px 20px rgba(0,0,0,0.4);
          transform: translateY(-50%) scale(1.05);
        }
        #zen-floating-ball .ball-icon {
          width: 20px;
          height: 20px;
          fill: none;
          stroke: rgba(255,255,255,0.8);
          stroke-width: 1.5;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        #zen-floating-panel {
          position: fixed;
          right: ${BALL_MARGIN + BALL_SIZE + 8}px;
          z-index: 2147483646;
          width: 280px;
          background: rgba(24,24,27,0.92);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 14px;
          box-shadow: 0 16px 48px rgba(0,0,0,0.4);
          overflow: hidden;
          display: none;
          flex-direction: column;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          color: white;
        }
        #zen-floating-panel.visible { display: flex; }
        #zen-panel-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 10px 14px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
        }
        #zen-panel-header .title { font-size: 12px; font-weight: 600; color: #d4d4d8; }
        #zen-panel-actions { display: flex; flex-direction: column; gap: 2px; padding: 8px; }
        .zen-action-btn {
          display: flex; align-items: center; gap: 10px;
          padding: 9px 10px; background: transparent;
          border: none; border-radius: 8px; cursor: pointer;
          transition: background 0.12s; color: #a1a1aa; font-size: 12px; text-align: left;
        }
        .zen-action-btn:hover { background: rgba(255,255,255,0.08); color: #e4e4e7; }
        .zen-action-btn svg {
          width: 16px; height: 16px; flex-shrink: 0;
          stroke: currentColor; fill: none; stroke-width: 1.5;
          stroke-linecap: round; stroke-linejoin: round;
        }
        .zen-action-btn .desc { font-size: 10px; color: #52525b; margin-top: 1px; }
        #zen-translate-status {
          padding: 6px 14px; font-size: 10px; color: #71717a; text-align: center; display: none;
        }
        #zen-translate-status.visible { display: block; }
        .zen-close-btn {
          background: none; border: none; color: #52525b; cursor: pointer;
          padding: 4px; border-radius: 6px; display: flex; align-items: center; justify-content: center;
        }
        .zen-close-btn:hover { color: #a1a1aa; background: rgba(255,255,255,0.06); }
        .zen-translated {
          border-bottom: 1px dashed rgba(59,130,246,0.4);
          cursor: help;
          position: relative;
        }
        .zen-original-tooltip {
          position: absolute;
          bottom: 100%;
          left: 0;
          max-width: 400px;
          padding: 6px 10px;
          background: rgba(24,24,27,0.95);
          backdrop-filter: blur(8px);
          color: #a1a1aa;
          font-size: 12px;
          line-height: 1.5;
          border-radius: 8px;
          border: 1px solid rgba(255,255,255,0.08);
          box-shadow: 0 4px 16px rgba(0,0,0,0.3);
          white-space: pre-wrap;
          z-index: 2147483647;
          pointer-events: none;
        }
      </style>
      <svg class="ball-icon" viewBox="0 0 24 24">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" stroke-width="0" fill="rgba(255,255,255,0.1)"/>
        <path d="M4 12h3l2-4 3 8 2-6 2 2h4"/>
      </svg>
    `;

    const panel = document.createElement('div');
    panel.id = 'zen-floating-panel';
    panel.innerHTML = `
      <div id="zen-panel-header">
        <span class="title">静谧助手</span>
        <button class="zen-close-btn" id="zen-panel-close">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div id="zen-panel-actions">
        <button class="zen-action-btn" id="zen-translate-page">
          <svg viewBox="0 0 24 24"><path d="M5 8l6 6"/><path d="M4 14l6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="M22 22l-5-10-5 10"/><path d="M14 18h6"/></svg>
          <div>
            <div>翻译页面</div>
            <div class="desc">直接替换页面文字，悬浮查看原文</div>
          </div>
        </button>
        <button class="zen-action-btn" id="zen-restore-page" style="display:none">
          <svg viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
          <div>
            <div>恢复原文</div>
            <div class="desc">还原页面为原始语言</div>
          </div>
        </button>
        <button class="zen-action-btn" id="zen-summarize-page">
          <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          <div>
            <div>总结页面</div>
            <div class="desc">AI 生成摘要</div>
          </div>
        </button>
        <button class="zen-action-btn" id="zen-goto-newtab">
          <svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <div><div>新标签页</div></div>
        </button>
      </div>
      <div id="zen-translate-status"></div>
    `;

    document.body.appendChild(ball);
    document.body.appendChild(panel);

    ball.addEventListener('mousedown', (e) => {
      isDragging = false;
      startY = e.clientY;
      ballY = parseInt(ball.style.top) || window.innerHeight / 2;
      const onMove = (ev) => {
        if (Math.abs(ev.clientY - startY) > 5) isDragging = true;
        if (isDragging) {
          const newY = Math.max(BALL_SIZE/2, Math.min(window.innerHeight - BALL_SIZE/2, ballY + (ev.clientY - startY)));
          ball.style.top = newY + 'px';
          ball.style.transform = 'translateY(-50%)';
          panel.style.top = Math.max(10, newY - 150) + 'px';
        }
      };
      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        if (!isDragging) togglePanel();
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });

    document.getElementById('zen-panel-close').addEventListener('click', () => {
      panel.classList.remove('visible'); expanded = false;
    });
    document.getElementById('zen-translate-page').addEventListener('click', () => { translatePageInline(); });
    document.getElementById('zen-restore-page').addEventListener('click', () => { restorePage(); });
    document.getElementById('zen-summarize-page').addEventListener('click', () => { summarizePage(); });
    document.getElementById('zen-goto-newtab').addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'OPEN_NEWTAB' });
    });

    return { ball, panel };
  }

  function togglePanel() {
    const panel = document.getElementById('zen-floating-panel');
    expanded = !expanded;
    if (expanded) {
      panel.classList.add('visible');
      const ball = document.getElementById('zen-floating-ball');
      const ballTop = parseInt(ball.style.top) || window.innerHeight / 2;
      panel.style.top = Math.max(10, ballTop - 150) + 'px';
    } else {
      panel.classList.remove('visible');
    }
  }

  function setStatus(text, show = true) {
    const el = document.getElementById('zen-translate-status');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('visible', show);
  }

  async function callAI(prompt, system) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        type: 'FLOATING_BALL_AI', question: prompt, system: system || ''
      }, (res) => {
        if (chrome.runtime.lastError) { reject(new Error(chrome.runtime.lastError.message)); return; }
        if (res?.success) resolve(res.data);
        else reject(new Error(res?.error || '请求失败'));
      });
    });
  }

  function getTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const tag = node.parentElement?.tagName;
        if (!tag || ['SCRIPT','STYLE','NOSCRIPT','IFRAME','SVG','CODE','PRE','TEXTAREA','INPUT'].includes(tag)) return NodeFilter.FILTER_REJECT;
        if (node.textContent.trim().length < 2) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  async function translatePageInline() {
    if (isTranslated) return;
    setStatus('正在翻译页面...');

    const textNodes = getTextNodes(document.body);
    const chunks = [];
    let current = [];
    let currentLen = 0;

    for (const node of textNodes) {
      const text = node.textContent.trim();
      if (!text) continue;
      current.push({ node, text });
      currentLen += text.length;
      if (currentLen > 1500) {
        chunks.push(current);
        current = [];
        currentLen = 0;
      }
    }
    if (current.length) chunks.push(current);

    if (chunks.length === 0) {
      setStatus('页面无可翻译内容', true);
      setTimeout(() => setStatus('', false), 2000);
      return;
    }

    let done = 0;
    for (const chunk of chunks) {
      try {
        const texts = chunk.map((c, i) => `[${i}] ${c.text}`).join('\n');
        const result = await callAI(
          `将以下编号文本翻译为简体中文，严格按相同编号格式输出，每行一条，只输出翻译结果不要解释：\n\n${texts}`,
          '你是翻译引擎。按编号格式逐条翻译，保持[编号]格式不变。'
        );

        const lines = result.split('\n').filter(l => l.trim());
        for (const line of lines) {
          const m = line.match(/^\[(\d+)\]\s*(.+)/);
          if (!m) continue;
          const idx = parseInt(m[1]);
          const translated = m[2].trim();
          if (idx < chunk.length && translated) {
            const item = chunk[idx];
            const span = document.createElement('span');
            span.className = 'zen-translated';
            span.textContent = translated;
            span.dataset.zenOriginal = item.text;

            span.addEventListener('mouseenter', function() {
              const tip = document.createElement('div');
              tip.className = 'zen-original-tooltip';
              tip.textContent = this.dataset.zenOriginal;
              this.appendChild(tip);
            });
            span.addEventListener('mouseleave', function() {
              const tip = this.querySelector('.zen-original-tooltip');
              if (tip) tip.remove();
            });

            item.node.parentNode.replaceChild(span, item.node);
          }
        }
        done++;
        setStatus(`翻译中... ${done}/${chunks.length}`);
      } catch (e) {
        console.warn('[ZenBall] 翻译块失败:', e);
      }
    }

    isTranslated = true;
    setStatus('翻译完成（悬浮文字查看原文）');
    setTimeout(() => setStatus('', false), 3000);
    document.getElementById('zen-translate-page').style.display = 'none';
    document.getElementById('zen-restore-page').style.display = '';
  }

  function restorePage() {
    document.querySelectorAll('.zen-translated').forEach(span => {
      const text = document.createTextNode(span.dataset.zenOriginal || span.textContent);
      span.parentNode.replaceChild(text, span);
    });
    isTranslated = false;
    setStatus('');
    document.getElementById('zen-translate-page').style.display = '';
    document.getElementById('zen-restore-page').style.display = 'none';
  }

  async function summarizePage() {
    setStatus('正在总结...');
    try {
      const body = document.body.cloneNode(true);
      body.querySelectorAll('script,style,nav,header,footer,aside,iframe,noscript').forEach(el => el.remove());
      const text = body.textContent.replace(/\s+/g, ' ').trim().slice(0, 6000);
      const result = await callAI(
        `请用简体中文总结以下网页内容，给出3-5条要点摘要：\n\n标题: ${document.title}\n\n${text}`,
        '你是摘要助手，简明扼要地总结核心内容。'
      );
      showResult('页面摘要', result);
      setStatus('', false);
    } catch (e) {
      setStatus('总结失败: ' + e.message);
      setTimeout(() => setStatus('', false), 3000);
    }
  }

  function showResult(title, content) {
    let overlay = document.getElementById('zen-result-overlay');
    if (overlay) overlay.remove();
    overlay = document.createElement('div');
    overlay.id = 'zen-result-overlay';
    overlay.innerHTML = `
      <style>
        #zen-result-overlay {
          position:fixed;inset:0;z-index:2147483647;
          background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;
          font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
        }
        #zen-result-box {
          background:rgba(24,24,27,0.95);backdrop-filter:blur(20px);
          border:1px solid rgba(255,255,255,0.08);border-radius:16px;
          width:520px;max-height:65vh;overflow-y:auto;padding:24px;color:#d4d4d8;
          box-shadow:0 20px 60px rgba(0,0,0,0.5);
        }
        #zen-result-box h3{font-size:15px;font-weight:600;margin:0 0 14px;color:white}
        #zen-result-box .content{font-size:13px;line-height:1.7;white-space:pre-wrap;color:#a1a1aa}
        #zen-result-box .close-row{margin-top:14px;text-align:right}
        #zen-result-box .close-btn{
          background:rgba(255,255,255,0.08);color:#d4d4d8;border:1px solid rgba(255,255,255,0.1);
          padding:7px 18px;border-radius:8px;cursor:pointer;font-size:12px;
        }
        #zen-result-box .close-btn:hover{background:rgba(255,255,255,0.12);color:white}
      </style>
      <div id="zen-result-box">
        <h3>${title}</h3>
        <div class="content">${escapeHtml(content)}</div>
        <div class="close-row"><button class="close-btn" id="zen-result-close">关闭</button></div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.getElementById('zen-result-close').addEventListener('click', () => overlay.remove());
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Init
  try {
    if (chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['floatingBallEnabled'], (data) => {
        if (chrome.runtime.lastError) { createBall(); return; }
        if (data?.floatingBallEnabled !== false) createBall();
      });
    } else {
      createBall();
    }
  } catch (e) {
    createBall();
  }
})();
