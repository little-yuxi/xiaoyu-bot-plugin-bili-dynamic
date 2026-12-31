// B 站动态推送「设置」页面：Cookie、监控账号（可开关 / 添加 / 删除）与推送群
export function settingsPageHtml () {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>B 站动态推送设置 · 小鱼机器人</title>
<style>
body{margin:0;background:var(--yc-bg,#f4f7fb);color:var(--yc-text,#1f2a3a);font-family:var(--yc-font,system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);}
header{padding:20px 24px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid color-mix(in srgb,var(--yc-text,#1f2a3a) 10%,transparent);background:var(--yc-surface,#fff);position:sticky;top:0;z-index:2;}
h1{margin:0;font-size:20px}.sub{color:var(--yc-muted,#7b8aa0);font-size:13px;margin-top:4px}
a{color:var(--yc-accent,#3b82f6);text-decoration:none;font-weight:600}
main{padding:18px;max-width:920px;margin:0 auto}
.notice{padding:10px 14px;border-radius:12px;font-size:13px;margin:0 0 14px;background:var(--yc-accent-soft,#e8f1ff);color:var(--yc-accent,#3b82f6);word-break:break-word}
.notice.error{background:#fff0f0;color:#c0392b}
.card{background:var(--yc-surface,#fff);border-radius:var(--yc-radius,14px);padding:16px;border:1px solid color-mix(in srgb,var(--yc-text,#1f2a3a) 8%,transparent);box-shadow:0 8px 24px rgba(15,35,70,.06);display:flex;flex-direction:column;gap:10px;margin-bottom:14px}
.card.active{border-color:color-mix(in srgb,var(--yc-accent,#3b82f6) 40%,transparent)}
.card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
h2{margin:0;font-size:16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.desc{margin:6px 0 0;color:var(--yc-muted,#7b8aa0);font-size:13px;line-height:1.6}
.meta{font-size:12px;color:var(--yc-muted,#7b8aa0);margin-top:4px}
.uid{font-size:12px;font-weight:600;color:var(--yc-muted,#7b8aa0)}
.list{display:grid;gap:14px;margin-bottom:14px}
.switch{position:relative;display:inline-block;width:46px;height:26px;flex:none}
.switch input{opacity:0;width:0;height:0}
.slider{position:absolute;inset:0;border-radius:999px;background:color-mix(in srgb,var(--yc-text,#1f2a3a) 18%,transparent);transition:.2s;cursor:pointer}
.slider:before{content:"";position:absolute;width:20px;height:20px;left:3px;top:3px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.25)}
.switch input:checked + .slider{background:var(--yc-accent,#3b82f6)}
.switch input:checked + .slider:before{transform:translateX(20px)}
button{font:inherit;font-size:13px;padding:8px 16px;border-radius:10px;border:1px solid color-mix(in srgb,var(--yc-text,#1f2a3a) 15%,transparent);background:var(--yc-surface,#fff);color:var(--yc-text,#1f2a3a);cursor:pointer}
button.primary{background:var(--yc-accent,#3b82f6);border-color:var(--yc-accent,#3b82f6);color:#fff;font-weight:600}
button.danger{color:#a34137;border-color:#f1b3aa}
button:disabled{opacity:.6;cursor:default}
textarea,input[type=text]{width:100%;box-sizing:border-box;font:inherit;font-size:13px;padding:10px 12px;border-radius:10px;border:1px solid color-mix(in srgb,var(--yc-text,#1f2a3a) 15%,transparent);background:var(--yc-surface,#fff);color:var(--yc-text,#1f2a3a);outline:none}
textarea{resize:vertical;min-height:76px;line-height:1.6}
input:focus,textarea:focus{border-color:var(--yc-accent,#3b82f6)}
.row-actions{display:flex;gap:8px;flex-wrap:wrap}
.field{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.field span{font-size:13px;color:var(--yc-muted,#7b8aa0);white-space:nowrap}
.field input{flex:1;min-width:180px}
.card-foot{display:flex;justify-content:flex-end}
.section-head{margin:18px 0 10px}
.section-head h2{font-size:15px}
.count{font-size:12px;font-weight:600;color:var(--yc-muted,#7b8aa0)}
.add-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.add-row input{flex:1;min-width:160px}
.empty{padding:26px;text-align:center;color:var(--yc-muted,#7b8aa0);font-size:13px;background:var(--yc-surface,#fff);border-radius:var(--yc-radius,14px);border:1px dashed color-mix(in srgb,var(--yc-text,#1f2a3a) 18%,transparent)}
</style>
</head>
<body>
<header>
  <div><h1>B 站动态推送</h1><div class="sub">监控账号 · 推送 QQ 群 · Cookie</div></div>
  <a href="/console/">返回控制台</a>
</header>
<main>
  <div class="notice" id="notice" hidden></div>

  <section class="card">
    <div class="card-head">
      <div><h2>B 站 Cookie</h2><p class="desc">用来读取 B 站动态。浏览器登录 B 站后复制 Cookie（至少包含 SESSDATA）粘贴到这里。</p></div>
      <div class="meta" id="cookieState">未保存</div>
    </div>
    <textarea id="cookie" placeholder="粘贴浏览器里的 B 站 Cookie（至少包含 SESSDATA）"></textarea>
    <div class="row-actions">
      <button type="button" class="primary" id="saveCookie">保存 Cookie</button>
      <button type="button" id="testCookie">测试</button>
      <button type="button" class="danger" id="clearCookie">清除 Cookie</button>
      <button type="button" id="runNow">立即检查</button>
    </div>
  </section>

  <div class="section-head">
    <h2>监控账号 <span class="count" id="count"></span></h2>
    <p class="desc">每个账号单独开关；开着且填了推送群时，每 60 秒检查一次，有新动态就推卡片 + 直达链接；抽奖、中奖转发自动过滤。</p>
  </div>
  <div class="list" id="accounts"></div>

  <section class="card">
    <h2>添加监控账号</h2>
    <p class="desc">B 站 Space 主页地址里的那串数字就是 UID。</p>
    <div class="add-row">
      <input type="text" id="addUid" inputmode="numeric" placeholder="B 站 UID（纯数字）">
      <input type="text" id="addName" placeholder="账号名称（如 原神）">
      <button type="button" class="primary" id="addAccount">添加账号</button>
    </div>
  </section>
</main>
<script>
(function () {
  var API = '/api/plugins/xiaoyubot.bili-dynamic';
  var state = { accounts: [], cookieSet: false, busy: false };
  function $ (id) { return document.getElementById(id); }
  function esc (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function showNotice (text, isError) {
    var el = $('notice');
    if (!text) { el.hidden = true; return; }
    el.textContent = text;
    el.className = 'notice' + (isError ? ' error' : '');
    el.hidden = false;
  }
  function api (path, opts) {
    var init = { method: (opts && opts.method) || 'GET', headers: { 'Accept': 'application/json' } };
    if (opts && opts.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    return fetch(API + path, init).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok || !data || data.ok === false) throw new Error((data && data.error) || ('请求失败（HTTP ' + res.status + '）'));
        return data;
      });
    });
  }
  function fmtTime (iso) {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString('zh-CN', { hour12: false }); } catch (e) { return String(iso); }
  }
  function statusText (st) {
    if (!st) return '还没检查过';
    if (!st.ok && st.error) return '上次检查失败：' + st.error;
    if (st.pushed) return '上次检查：推送了 ' + st.pushed + ' 条 · ' + fmtTime(st.at);
    return '上次检查：正常' + (st.count ? '（' + st.count + ' 条动态）' : '') + ' · ' + fmtTime(st.at);
  }
  function parseGroups (value) {
    var out = [];
    String(value || '').split(/[\\s,，;；]+/).forEach(function (part) {
      if (/^\\d{5,15}$/.test(part) && out.indexOf(part) < 0 && out.length < 10) out.push(part);
    });
    return out;
  }
  function renderAccounts () {
    var box = $('accounts');
    $('count').textContent = state.accounts.length ? ('（' + state.accounts.length + ' 个）') : '';
    if (!state.accounts.length) {
      box.innerHTML = '<div class="empty">还没有监控账号，往下添加一个 B 站 UID 吧～</div>';
      return;
    }
    box.innerHTML = state.accounts.map(function (a) {
      return '<article class="card' + (a.enabled ? ' active' : '') + '" data-uid="' + esc(a.uid) + '">'
        + '<div class="card-head"><div><h2>' + esc(a.name) + '<span class="uid">UID ' + esc(a.uid) + '</span></h2>'
        + '<div class="meta">' + esc(statusText(a.status)) + '</div></div>'
        + '<label class="switch"><input type="checkbox" data-role="enabled"' + (a.enabled ? ' checked' : '') + '><span class="slider"></span></label></div>'
        + '<div class="field"><span>推送 QQ 群</span><input type="text" data-role="groups" value="' + esc((a.groups || []).join(', ')) + '" placeholder="群号，多个用逗号或空格分开"></div>'
        + '<div class="card-foot"><button type="button" class="danger" data-act="del">删除账号</button></div>'
        + '</article>';
    }).join('');
  }
  function reload () {
    return api('/settings').then(function (data) {
      state.cookieSet = Boolean(data.cookieSet);
      state.accounts = (data.accounts || []).map(function (a) {
        return { uid: a.uid, name: a.name, enabled: a.enabled, groups: a.groups || [], status: a.status || null };
      });
      $('cookieState').textContent = state.cookieSet ? '已保存' : '未保存';
      $('cookie').placeholder = state.cookieSet ? '已保存 Cookie；粘贴新的会覆盖' : '粘贴浏览器里的 B 站 Cookie（至少包含 SESSDATA）';
      renderAccounts();
    });
  }
  function saveAccounts (okMsg) {
    var payload = state.accounts.map(function (a) {
      return { uid: a.uid, name: a.name, enabled: a.enabled, groups: a.groups };
    });
    return api('/settings', { method: 'POST', body: { accounts: payload } }).then(function () {
      if (okMsg) showNotice(okMsg, false);
      return reload().then(function () { return true; });
    }).catch(function (err) {
      showNotice('保存失败：' + err.message, true);
      return reload().then(function () { return false; });
    });
  }
  function findAccount (uid) {
    var found = null;
    state.accounts.forEach(function (a) { if (a.uid === uid) found = a; });
    return found;
  }

  $('saveCookie').addEventListener('click', function () {
    var value = $('cookie').value.trim();
    if (!value) { showNotice('先粘贴 Cookie 再保存～', true); return; }
    api('/settings', { method: 'POST', body: { cookie: value } }).then(function () {
      $('cookie').value = '';
      showNotice('Cookie 已保存', false);
      return reload();
    }).catch(function (err) { showNotice('保存失败：' + err.message, true); });
  });
  $('testCookie').addEventListener('click', function () {
    var btn = $('testCookie');
    if (btn.disabled) return;
    btn.disabled = true;
    api('/test-cookie', { method: 'POST' }).then(function (data) {
      showNotice(data.message || (data.valid ? 'Cookie 有效' : 'Cookie 无效'), !data.valid);
    }).catch(function (err) {
      showNotice('测试失败：' + err.message, true);
    }).then(function () { btn.disabled = false; });
  });
  $('clearCookie').addEventListener('click', function () {
    if (!confirm('确定清除已保存的 B 站 Cookie 吗？')) return;
    api('/settings', { method: 'POST', body: { clearCookie: true } }).then(function () {
      showNotice('Cookie 已清除', false);
      return reload();
    }).catch(function (err) { showNotice('清除失败：' + err.message, true); });
  });
  $('runNow').addEventListener('click', function () {
    var btn = $('runNow');
    if (state.busy) return;
    state.busy = true;
    btn.disabled = true;
    api('/run', { method: 'POST' }).then(function (data) {
      if (data.error) showNotice('检查失败：' + data.error, true);
      else showNotice('检查完成', false);
      return reload();
    }).catch(function (err) {
      showNotice('检查失败：' + err.message, true);
      return reload();
    }).then(function () {
      state.busy = false;
      btn.disabled = false;
    });
  });
  $('accounts').addEventListener('change', function (e) {
    var input = e.target;
    var role = input && input.getAttribute ? input.getAttribute('data-role') : '';
    if (!role) return;
    var card = input.closest('.card[data-uid]');
    if (!card) return;
    var account = findAccount(card.getAttribute('data-uid'));
    if (!account) return;
    if (role === 'enabled') account.enabled = input.checked;
    else if (role === 'groups') account.groups = parseGroups(input.value);
    saveAccounts(role === 'groups' ? '' : '已保存');
  });
  $('accounts').addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('button[data-act="del"]') : null;
    if (!btn) return;
    var card = btn.closest('.card[data-uid]');
    if (!card) return;
    var uid = card.getAttribute('data-uid');
    var account = findAccount(uid);
    if (!account) return;
    if (!confirm('删除监控账号「' + account.name + '」（UID ' + uid + '）？')) return;
    state.accounts = state.accounts.filter(function (a) { return a.uid !== uid; });
    saveAccounts('账号已删除');
  });
  $('addAccount').addEventListener('click', function () {
    var uid = $('addUid').value.trim();
    var name = $('addName').value.trim();
    if (!/^\\d{1,20}$/.test(uid)) { showNotice('B 站 UID 填纯数字哦', true); return; }
    if (!name) { showNotice('给账号起个名字吧', true); return; }
    if (name.length > 30) { showNotice('账号名称最多 30 个字', true); return; }
    if (findAccount(uid)) { showNotice('这个 UID 已经在列表里了', true); return; }
    state.accounts.push({ uid: uid, name: name, enabled: true, groups: [], status: null });
    saveAccounts('账号已添加').then(function (ok) {
      if (ok) { $('addUid').value = ''; $('addName').value = ''; }
    });
  });

  reload().catch(function (err) { showNotice('读取失败：' + err.message, true); });
})();
</script>
</body>
</html>`;
}
