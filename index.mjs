import {
  DEFAULT_ACCOUNTS,
  fetchFeed,
  fetchFeedWithRetry,
  parseDynamic,
  isLotteryDynamic,
  normalizeCookie,
} from './lib/feed.mjs'
import { renderDynamicCard } from './lib/render.mjs'
import { DYNAMIC_SUB, DYNAMIC_TIP, pickPhrase } from './lib/phrases.mjs'
import { settingsPageHtml } from './lib/settings-page.mjs'

const CHECK_INTERVAL_MS = 60 * 1000
const SEEN_LIMIT = 40
const MAX_GROUPS = 10
const MAX_ACCOUNTS = 30
const MAX_ACCOUNT_NAME = 30

let running = false
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function normalizeGroups(value) {
  const raw = Array.isArray(value) ? value : String(value ?? '').split(/[\s,，;；]+/)
  const out = []
  for (const item of raw) {
    const g = String(item ?? '').trim()
    if (/^\d{5,15}$/.test(g) && !out.includes(g)) out.push(g)
    if (out.length >= MAX_GROUPS) break
  }
  return out
}

// 账号列表：新格式是数组（可增删），旧格式是 { uid: { enabled, groups } } 映射，读的时候自动转过来
function normalizeAccounts(value) {
  if (Array.isArray(value)) {
    const out = []
    const seen = new Set()
    for (const item of value) {
      if (!item || typeof item !== 'object') continue
      const uid = String(item.uid ?? '').trim()
      if (!/^\d{1,20}$/.test(uid) || seen.has(uid)) continue
      const fallback = DEFAULT_ACCOUNTS.find((a) => a.uid === uid)
      const name = String(item.name ?? fallback?.name ?? '').trim().slice(0, MAX_ACCOUNT_NAME) || `账号 ${uid}`
      out.push({ uid, name, enabled: item.enabled !== false, groups: normalizeGroups(item.groups) })
      seen.add(uid)
    }
    return out
  }
  if (value && typeof value === 'object') {
    return DEFAULT_ACCOUNTS.map((account) => {
      const raw = value[account.uid]
      if (raw && typeof raw === 'object') {
        return {
          uid: account.uid,
          name: account.name,
          enabled: raw.enabled !== false,
          groups: normalizeGroups(raw.groups),
        }
      }
      return { uid: account.uid, name: account.name, enabled: raw !== false, groups: [] }
    })
  }
  return DEFAULT_ACCOUNTS.map((account) => ({
    uid: account.uid,
    name: account.name,
    enabled: true,
    groups: [],
  }))
}

async function getSettings(ctx) {
  const stored = (await ctx.storage.get('settings')) || {}
  return {
    cookie: normalizeCookie(stored?.cookie || ''),
    accounts: normalizeAccounts(stored?.accounts),
  }
}

export async function pushDynamics(ctx, account, dyns, groups) {
  let card = null
  try {
    card = await renderDynamicCard(ctx, {
      game: account.name,
      sub: pickPhrase(DYNAMIC_SUB, '本鱼蹲到新动态啦～'),
      tip: pickPhrase(DYNAMIC_TIP, '有新动态本鱼就报，不用自己去刷～'),
      dyns,
    })
  } catch (err) {
    ctx.logger?.warn?.(`B站动态推送：${account.name} 卡片渲染失败，改发文字链接：${err?.message || err}`)
  }
  const linkText = dyns.length === 1
    ? `直达链接：${dyns[0].url}`
    : `直达链接：\n${dyns.map((d, i) => `${i + 1}. ${d.url}`).join('\n')}`
  const errors = []
  let sent = 0
  for (const group of groups) {
    const target = { groupId: group, chatId: group }
    if (card) {
      try {
        await ctx.sendImage(target, { filename: `bili-dynamic-${account.uid}.png`, buffer: card, contentType: 'image/png' })
      } catch (err) {
        errors.push(`群 ${group} 卡片发送失败：${err?.message || err}`)
      }
      await sleep(800)
    }
    try {
      await ctx.reply(target, linkText)
      sent += 1
    } catch (err) {
      errors.push(`群 ${group} 链接发送失败：${err?.message || err}`)
    }
    await sleep(250)
  }
  return { sent, errors, card: Boolean(card) }
}

export async function runOnce(ctx) {
  if (running) return { busy: true }
  running = true
  try {
    const settings = await getSettings(ctx)
    if (!settings.cookie) {
      ctx.logger?.warn?.('B站动态推送：还没有配置 Cookie，跳过本轮')
      return { error: '还没有配置 B 站 Cookie，先到插件设置页保存 Cookie', results: [] }
    }
    if (!settings.accounts.length) {
      ctx.logger?.warn?.('B站动态推送：还没有添加监控账号，跳过本轮')
      return { error: '还没有添加监控账号，先到插件设置页添加要推送的 B 站账号', results: [] }
    }
    const seen = (await ctx.storage.get('seen')) || {}
    const statusMap = (await ctx.storage.get('status')) || {}
    let seenChanged = false
    const results = []

    for (const account of settings.accounts) {
      if (!account.enabled) continue
      const st = {
        at: new Date().toISOString(),
        ok: false,
        count: 0,
        pushed: 0,
        filtered: 0,
        seeded: false,
        error: '',
      }
      try {
        const json = await fetchFeedWithRetry(ctx, account.uid, settings.cookie)
        const items = Array.isArray(json?.data?.items)
          ? json.data.items.filter((it) => it && it.id_str)
          : []
        st.count = items.length
        const old = Array.isArray(seen[account.uid]) ? seen[account.uid] : []
        const oldSet = new Set(old)
        let fresh = []
        if (!old.length) {
          st.seeded = true
          ctx.logger?.info?.(`B站动态推送：${account.name} 首次记录 ${items.length} 条动态（不补发）`)
        } else {
          fresh = items.filter((it) => !oldSet.has(it.id_str))
        }
        const freshDyns = fresh.slice().reverse().map((it) => parseDynamic(account.name, it))
        const toPush = []
        for (const dyn of freshDyns) {
          if (isLotteryDynamic(dyn)) st.filtered += 1
          else toPush.push(dyn)
        }
        const groups = account.groups
        if (toPush.length && groups.length) {
          const sent = await pushDynamics(ctx, account, toPush, groups)
          st.pushed = sent.sent > 0 ? toPush.length : 0
          st.card = sent.card
          if (sent.errors.length) st.error = sent.errors.join('；')
        } else if (toPush.length) {
          ctx.logger?.info?.(`B站动态推送：${account.name} 有新动态 ${toPush.length} 条，但还没配置 QQ 群`)
        }
        st.ok = !st.error
        if (toPush.length || st.filtered) {
          ctx.logger?.info?.(
            `B站动态推送：${account.name} 推送 ${toPush.length} 条新动态`
            + (st.filtered ? `（过滤抽奖/中奖转发 ${st.filtered} 条）` : ''),
          )
        }
        const merged = [...new Set([...items.map((it) => it.id_str), ...old])].slice(0, SEEN_LIMIT)
        if (JSON.stringify(merged) !== JSON.stringify(old)) {
          seen[account.uid] = merged
          seenChanged = true
        }
      } catch (err) {
        st.error = err?.name === 'TimeoutError' ? '请求超时' : (err?.message || '获取失败')
        ctx.logger?.warn?.(`B站动态推送：${account.name} ${st.error}`)
      }
      statusMap[account.uid] = st
      results.push({ uid: account.uid, name: account.name, ...st })
      await sleep(1000 + Math.floor(Math.random() * 1000))
    }
    if (seenChanged) await ctx.storage.set('seen', seen)
    await ctx.storage.set('status', statusMap)
    return { results }
  } catch (err) {
    ctx.logger?.warn?.(`B站动态推送：检查失败：${err?.message || err}`)
    return { error: err?.message || '检查失败', results: [] }
  } finally {
    running = false
  }
}

export default {
  async setup(ctx) {
    try {
      ctx.job('watch', {
        intervalMs: CHECK_INTERVAL_MS,
        handler: () => runOnce(ctx),
        runOnStart: false,
      })
    } catch (err) {
      ctx.logger?.warn?.(`B站动态推送：定时任务注册失败：${err?.message || err}`)
    }

    if (ctx.web && typeof ctx.web.page === 'function' && typeof ctx.web.route === 'function') {
      ctx.web.page({ slug: 'settings', title: 'B 站动态推送设置', nav: 'more', html: settingsPageHtml() })

      ctx.web.route('GET', '/settings', async () => {
        const settings = await getSettings(ctx)
        const statusMap = (await ctx.storage.get('status')) || {}
        return {
          ok: true,
          cookieSet: Boolean(settings.cookie),
          running,
          accounts: settings.accounts.map((account) => ({
            uid: account.uid,
            name: account.name,
            enabled: account.enabled,
            groups: account.groups,
            status: statusMap[account.uid] || null,
          })),
        }
      })

      ctx.web.route('POST', '/settings', async ({ body } = {}) => {
        const settings = await getSettings(ctx)
        const input = body || {}
        if (input.clearCookie === true) {
          settings.cookie = ''
        } else if (typeof input.cookie === 'string' && input.cookie.trim()) {
          settings.cookie = normalizeCookie(input.cookie)
        }
        if (Array.isArray(input.accounts)) {
          const accounts = []
          const seenUids = new Set()
          for (const item of input.accounts) {
            const uid = String(item?.uid ?? '').trim()
            const name = String(item?.name ?? '').trim()
            if (!/^\d{1,20}$/.test(uid)) return { ok: false, error: 'B 站 UID 必须是数字' }
            if (!name) return { ok: false, error: '账号名称不能为空' }
            if (name.length > MAX_ACCOUNT_NAME) return { ok: false, error: `账号名称最多 ${MAX_ACCOUNT_NAME} 个字` }
            if (seenUids.has(uid)) return { ok: false, error: `B 站 UID 重复：${uid}` }
            if (accounts.length >= MAX_ACCOUNTS) return { ok: false, error: `最多监控 ${MAX_ACCOUNTS} 个账号` }
            seenUids.add(uid)
            accounts.push({
              uid,
              name,
              enabled: item.enabled !== false,
              groups: normalizeGroups(item.groups),
            })
          }
          settings.accounts = accounts
        }
        await ctx.storage.set('settings', settings)
        return { ok: true, cookieSet: Boolean(settings.cookie), accounts: settings.accounts }
      })

      ctx.web.route('POST', '/test-cookie', async () => {
        const settings = await getSettings(ctx)
        if (!settings.cookie) return { ok: true, valid: false, message: '还没有保存 Cookie' }
        const account = settings.accounts.find((a) => a.enabled) || settings.accounts[0]
        if (!account) return { ok: true, valid: false, message: '还没有添加监控账号' }
        try {
          const json = await fetchFeed(ctx, account.uid, settings.cookie)
          if (json?.code === 0) {
            const count = Array.isArray(json?.data?.items) ? json.data.items.length : 0
            return { ok: true, valid: true, message: `Cookie 有效，${account.name} 最近有 ${count} 条动态` }
          }
          return {
            ok: true,
            valid: false,
            message: `B 站返回 code ${json?.code ?? '未知'}${json?.message ? `：${json.message}` : ''}`,
          }
        } catch (err) {
          return {
            ok: true,
            valid: false,
            message: err?.name === 'TimeoutError' ? '请求超时了，稍后再试' : (err?.message || '请求失败'),
          }
        }
      })

      ctx.web.route('POST', '/run', async () => {
        const result = await runOnce(ctx)
        return { ok: true, ...result }
      })
    }
  },
}
