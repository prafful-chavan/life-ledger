/**
 * Life Ledger — password-protected encrypted vault (+ Google Drive sync).
 */
(function () {
  const SESSION_KEY = "lifeLedgerSession:v1";
  // Old "remember" record: it held the master password in plain text. Only read (and deleted) to convert it, never written.
  const REMEMBER_KEY = "lifeLedgerRemember:v1";
  // New marker: when the remembered session ends. No secret is in it (see remember-core.js).
  const REMEMBER_MARK = "lifeLedgerRemember:v2";
  const SESSION_HOURS = 12;
  const REMEMBER_DAYS = 30;
  const PBKDF2_ITERATIONS = 250000;

  let vaultMeta = null;
  let unlockedPayload = null;
  let lastDriveFetchTime = 0;

  function enc() {
    return new TextEncoder();
  }

  function dec() {
    return new TextDecoder();
  }

  function bytesToBase64(bytes) {
    const arr = new Uint8Array(bytes);
    let bin = "";
    const chunkSize = 0xffff;
    for (let i = 0; i < arr.length; i += chunkSize) {
      bin += String.fromCharCode(...arr.subarray(i, i + chunkSize));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function randomBytes(length) {
    return crypto.getRandomValues(new Uint8Array(length));
  }

  async function deriveAesKey(password, salt) {
    const keyMaterial = await crypto.subtle.importKey("raw", enc().encode(password), "PBKDF2", false, [
      "deriveKey",
    ]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  // ─── Compression helpers (native CompressionStream / DecompressionStream) ──
  // These are available in all modern browsers: Chrome 80+, Safari 16.4+, Firefox 113+

  function supportsCompression() {
    return typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";
  }

  async function compressBytes(inputBytes) {
    if (!supportsCompression()) return inputBytes;
    const cs = new CompressionStream("gzip");
    const writer = cs.writable.getWriter();
    writer.write(inputBytes);
    writer.close();
    const chunks = [];
    const reader = cs.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    let totalLen = 0;
    for (const c of chunks) totalLen += c.length;
    const result = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) { result.set(c, offset); offset += c.length; }
    return result;
  }

  async function decompressBytes(compressedBytes) {
    if (!supportsCompression()) throw new Error("Decompression not supported");
    const ds = new DecompressionStream("gzip");
    const writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    const chunks = [];
    const reader = ds.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    let totalLen = 0;
    for (const c of chunks) totalLen += c.length;
    const result = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) { result.set(c, offset); offset += c.length; }
    return result;
  }

  async function encryptJson(key, payload) {
    const iv = randomBytes(12);
    const jsonBytes = enc().encode(JSON.stringify(payload));
    // Compress before encrypting to reduce payload size
    let plaintext;
    let compressed = false;
    if (supportsCompression()) {
      try {
        plaintext = await compressBytes(jsonBytes);
        compressed = true;
        const ratio = ((1 - plaintext.length / jsonBytes.length) * 100).toFixed(0);
        console.log(`[auth.js] Vault compressed: ${jsonBytes.length} → ${plaintext.length} bytes (${ratio}% reduction)`);
      } catch (e) {
        console.warn("[auth.js] Compression failed, falling back to uncompressed:", e);
        plaintext = jsonBytes;
      }
    } else {
      plaintext = jsonBytes;
    }
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
    return { iv: bytesToBase64(iv), ciphertext: bytesToBase64(ciphertext), compressed };
  }

  async function decryptJson(key, ivB64, ciphertextB64, isCompressed = false) {
    const iv = base64ToBytes(ivB64);
    const ciphertext = base64ToBytes(ciphertextB64);
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
    let jsonBytes;
    if (isCompressed && supportsCompression()) {
      try {
        jsonBytes = await decompressBytes(new Uint8Array(plaintext));
      } catch (e) {
        console.warn("[auth.js] Decompression failed, trying as raw JSON:", e);
        jsonBytes = new Uint8Array(plaintext);
      }
    } else {
      jsonBytes = new Uint8Array(plaintext);
    }
    return JSON.parse(dec().decode(jsonBytes));
  }

  /** Where the remembered key lives: IndexedDB, which can hold a non-extractable key (localStorage cannot). */
  function rememberStore() {
    const open = () => new Promise((resolve, reject) => {
      const req = indexedDB.open("lifeLedgerRemember", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("k");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const run = async (mode, fn) => {
      const db = await open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction("k", mode);
        const out = fn(tx.objectStore("k"));
        tx.oncomplete = () => { db.close(); resolve(out && out.result); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
      });
    };
    return {
      get: () => run("readonly", (st) => st.get("v2")),
      put: (rec) => run("readwrite", (st) => st.put(rec, "v2")),
      del: () => run("readwrite", (st) => st.delete("v2")),
    };
  }

  function readSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(REMEMBER_MARK) || localStorage.getItem(REMEMBER_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session?.expiresAt || Date.now() > session.expiresAt) {
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(REMEMBER_MARK);
        return null;
      }
      return session;
    } catch {
      return null;
    }
  }

  function writeSession(expiresAt) {
    const session = { expiresAt, ok: true };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(REMEMBER_MARK);
    localStorage.removeItem(REMEMBER_KEY);
    try { rememberStore().del().catch(() => {}); } catch { /* no IndexedDB: nothing was kept */ }
    unlockedPayload = null;
  }

  function rememberPasswordEnabled() {
    return document.getElementById("rememberDevice")?.checked !== false;
  }

  /**
   * Keep this device signed in for 30 days WITHOUT keeping the password: the vault's key (non-extractable), its salt and the sync
   * token go to IndexedDB; only the end date goes to localStorage. Called with the live key right after a successful unlock.
   */
  async function saveRemembered(password, key, salt) {
    const shortExpiry = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
    localStorage.removeItem(REMEMBER_KEY);
    const R = window.LifeLedgerRemember;
    if (!rememberPasswordEnabled() || !key || !salt || !R || !window.LifeLedgerSync?.deriveToken || typeof indexedDB === "undefined") {
      localStorage.removeItem(REMEMBER_MARK);
      try { await rememberStore().del(); } catch { /* nothing was kept */ }
      writeSession(shortExpiry);
      return;
    }
    try {
      const token = await window.LifeLedgerSync.deriveToken(password);
      const rec = R.newRecord({ key, salt: bytesToBase64(salt), token, now: Date.now() });
      localStorage.setItem(REMEMBER_MARK, JSON.stringify(await R.save(rememberStore(), rec, Date.now())));
      writeSession(rec.expiresAt);
    } catch (e) {
      console.warn("[auth.js] Could not remember this device:", e && e.message);
      localStorage.removeItem(REMEMBER_MARK);
      writeSession(shortExpiry);
    }
  }

  function vaultInnerPayload(data, totpSecret, sync) {
    const inner = {
      totpSecret: totpSecret || null,
      data,
    };
    if (sync) inner.sync = sync;
    try {
      const gw = localStorage.getItem("lifeLedgerStockProxyUrl");
      if (gw) inner.gatewayUrl = gw;
    } catch { /* ignore */ }
    return inner;
  }

  function cloneJson(value) {
    return value === undefined ? value : JSON.parse(JSON.stringify(value));
  }

  // After the app has normalised the data it renders, make that the diff baseline so
  // normalisation alone is never mistaken for a user edit.
  function rebaseline() {
    const live = window.LifeLedgerApp?.getState?.();
    if (live && unlockedPayload) unlockedPayload.data = cloneJson(live);
  }

  // Strictly increasing edit clock so two quick saves never share a timestamp.
  let lastStampMs = 0;
  function nextStampMs() {
    lastStampMs = Math.max(Date.now(), lastStampMs + 1);
    return lastStampMs;
  }

  /**
   * Create a content fingerprint for an item without an id.
   * Uses a fast string hash of key properties to detect duplicates.
   */
  function itemContentKey(item) {
    // For chat messages: role + text + timestamp is unique enough
    if (item.role !== undefined && item.text !== undefined) {
      return `chat:${item.role}:${item.text}:${item.at || ''}`;
    }
    // Fallback: JSON-stringify the whole item (slow but safe)
    return JSON.stringify(item);
  }

  /**
   * Compute a fast hash of vault data content for comparison.
   * Returns a string fingerprint that changes when data changes.
   */
  function vaultDataFingerprint(data) {
    if (!data) return 'null';
    const arrayKeys = [
      'income', 'expenses', 'assets', 'liabilities',
      'mutualFunds', 'stocks', 'fd', 'epf', 'bonds', 'ppf',
      'gold', 'silver', 'crypto', 'usstocks', 'banksaving', 'others',
      'goals', 'tasks', 'studies', 'workouts', 'habits', 'chat'
    ];
    // Count entries and collect all IDs/content keys for a deterministic fingerprint
    const parts = [];
    for (const key of arrayKeys) {
      const arr = Array.isArray(data[key]) ? data[key] : [];
      const ids = arr.map(item => item.id || itemContentKey(item)).sort();
      parts.push(`${key}:${ids.length}:[${ids.join(',')}]`);
    }
    return parts.join('|');
  }

  function mergeVaultData(localData, remoteData) {
    if (!localData) return remoteData;
    if (!remoteData) return localData;
    const merged = { ...localData };
    const arrayKeys = [
      'income', 'expenses', 'assets', 'liabilities',
      'mutualFunds', 'stocks', 'fd', 'epf', 'bonds', 'ppf',
      'gold', 'silver', 'crypto', 'usstocks', 'banksaving', 'others',
      'goals', 'tasks', 'studies', 'workouts', 'habits', 'chat'
    ];
    arrayKeys.forEach(key => {
      const localArr = Array.isArray(localData[key]) ? localData[key] : [];
      const remoteArr = Array.isArray(remoteData[key]) ? remoteData[key] : [];
      if (!localArr.length && !remoteArr.length) { merged[key] = []; return; }
      if (!localArr.length) { merged[key] = remoteArr; return; }
      if (!remoteArr.length) { merged[key] = localArr; return; }

      const mergedList = [];
      const seenIds = new Set();
      // Track content fingerprints for items without IDs (e.g. chat messages)
      const seenContentKeys = new Set();

      const addItem = (item) => {
        if (!item) return;
        if (item.id) {
          // ID-based dedup (standard path)
          if (seenIds.has(item.id)) return;
          seenIds.add(item.id);
        } else {
          // Content-based dedup for items without IDs (chat, etc.)
          const contentKey = itemContentKey(item);
          if (seenContentKeys.has(contentKey)) return;
          seenContentKeys.add(contentKey);
        }
        mergedList.push(item);
      };

      // Keep local first, then remote
      localArr.forEach(addItem);
      remoteArr.forEach(addItem);

      merged[key] = mergedList;
    });
    return merged;
  }

  function countEntries(data) {
    if (!data) return 0;
    return ['income','expenses','assets','liabilities','mutualFunds','stocks',
      'fd','epf','bonds','ppf','gold','silver','crypto','usstocks',
      'banksaving','others','goals','tasks','studies','workouts','habits'
    ].reduce((total, key) => total + (Array.isArray(data[key]) ? data[key].length : 0), 0);
  }

  async function loadVaultFromDrive() {
    if (!window.LifeLedgerDrive?.tryRestoreVault) return null;
    try {
      return await window.LifeLedgerDrive.tryRestoreVault();
    } catch (error) {
      console.warn("Drive restore:", error);
      return null;
    }
  }

  /**
   * Load the vault, preferring whichever copy (local or Drive) is newer.
   * This ensures a fresh device always gets the latest data from Drive.
   */
  async function loadVaultFile() {
    let local = null;
    if (window.LifeLedgerVaultStore) {
      local = await window.LifeLedgerVaultStore.load();
    }

    const remote = await loadVaultFromDrive();

    // Record when we last fetched from Drive so unlockApp can skip redundant sync
    if (remote) lastDriveFetchTime = Date.now();

    if (!local && !remote) return null;
    if (!local) {
      // Fresh device — save Drive vault locally
      if (window.LifeLedgerVaultStore) await window.LifeLedgerVaultStore.save(remote);
      console.log("[auth.js] Loaded vault from Drive (no local copy).");
      return remote;
    }
    if (!remote) {
      console.log("[auth.js] Loaded vault from local storage (Drive unavailable).");
      return local;
    }

    const localTime = new Date(local.updatedAt || 0).getTime();
    const remoteTime = new Date(remote.updatedAt || 0).getTime();

    if (remoteTime > localTime) {
      // Drive has newer data — use it and update local
      if (window.LifeLedgerVaultStore) await window.LifeLedgerVaultStore.save(remote);
      console.log(`[auth.js] Drive vault is newer (${remote.updatedAt} vs local ${local.updatedAt}). Using Drive copy.`);
      return remote;
    }

    console.log(`[auth.js] Local vault is current. Using local copy.`);
    return local;
  }

  let currentSyncState = "synced"; // "syncing", "synced", "failed"

  function updateSyncStatusUI(state) {
    currentSyncState = state;
    const badge = document.getElementById("topbarSyncStatus");
    if (!badge) return;
    if (window.LifeLedgerSync?.isConfigured?.()) return; // gateway badge owns the indicator

    if (!window.LifeLedgerDrive?.hasLinkedDrive?.()) {
      badge.style.display = "none";
      return;
    }

    badge.style.display = "flex";
    badge.className = "sync-status " + state;
    
    const iconEl = badge.querySelector(".sync-icon");
    const textEl = badge.querySelector(".sync-text");

    if (state === "syncing") {
      if (iconEl) iconEl.textContent = "⟳";
      if (textEl) textEl.textContent = "Saving to Drive...";
    } else if (state === "synced") {
      if (iconEl) iconEl.textContent = "✓";
      if (textEl) textEl.textContent = "Saved to Drive";
    } else if (state === "failed") {
      if (iconEl) iconEl.textContent = "⚠";
      if (textEl) textEl.textContent = "Sync failed (retry)";
    }
  }

  // Register beforeunload handler to warn users if sync is in progress
  window.addEventListener("beforeunload", (event) => {
    if (currentSyncState === "syncing") {
      event.preventDefault();
      event.returnValue = "Google Drive sync is in progress. Are you sure you want to leave?";
      return event.returnValue;
    }
  });

  let activeUploadPromise = null;
  let nextUploadVault = null;
  let saveGeneration = 0;
  const MAX_UPLOAD_RETRIES = 3;

  // Session gate: auto-uploads are blocked until the first successful sync (pull)
  // completes. This prevents stale local data from overwriting fresh Drive data
  // when opening the app on a device that hasn't been used recently.
  let hasSyncedThisSession = false;

  function triggerDriveUpload(vault) {
    if (!window.LifeLedgerDrive?.hasLinkedDrive?.()) return;

    // CRITICAL: Do NOT auto-push to Drive until we've confirmed our local data
    // is current by doing at least one pull from Drive this session.
    if (!hasSyncedThisSession) {
      console.log("[auth.js] Auto-upload skipped — session not yet synced with Drive. Use 'Push to Drive' for manual upload.");
      return;
    }

    saveGeneration++;
    nextUploadVault = vault;

    if (activeUploadPromise) {
      return;
    }

    const runUpload = async () => {
      const currentVault = nextUploadVault;
      const currentGen = saveGeneration;
      nextUploadVault = null;
      if (!currentVault) return;

      updateSyncStatusUI("syncing");

      activeUploadPromise = (async () => {
        let retries = 0;
        while (retries <= MAX_UPLOAD_RETRIES) {
          // If a newer save was queued while we were retrying, abort this one
          if (saveGeneration > currentGen && nextUploadVault) {
            console.log("[auth.js] Newer save queued, skipping current upload.");
            break;
          }
          try {
            console.log(`[auth.js] Uploading vault to Google Drive${retries > 0 ? ` (retry ${retries})` : ''}...`);
            await window.LifeLedgerDrive.saveVault(currentVault);
            // Update cached remote time so background poller knows we're current
            if (currentVault.updatedAt) {
              window.LifeLedgerDrive.updateCachedRemoteTime?.(currentVault.updatedAt);
            }
            console.log("[auth.js] Google Drive upload completed successfully.");
            updateDriveBadge();
            markLastSynced();
            updateSyncStatusUI("synced");
            return; // success
          } catch (error) {
            retries++;
            if (retries > MAX_UPLOAD_RETRIES) {
              console.warn("[auth.js] Drive upload failed after max retries:", error);
              toastAuth("Google Drive sync failed. Will retry on next change.");
              updateSyncStatusUI("failed");
            } else {
              const backoffMs = Math.min(1000 * Math.pow(2, retries - 1), 8000);
              console.warn(`[auth.js] Upload retry ${retries}/${MAX_UPLOAD_RETRIES} in ${backoffMs}ms:`, error.message);
              await new Promise(r => setTimeout(r, backoffMs));
            }
          }
        }
      })();

      await activeUploadPromise;
      activeUploadPromise = null;

      if (nextUploadVault) {
        runUpload();
      }
    };

    runUpload();
  }

  // Saves run one at a time, and a vault built from OLDER data never overwrites one built from
  // newer data (each vault carries the sequence number taken when its data was captured).
  let dataSeq = 0;
  let savedSeq = 0;
  let vaultSaveChain = Promise.resolve();

  function saveVaultFile(vault, seq = ++dataSeq) {
    if (!window.LifeLedgerVaultStore) {
      return Promise.reject(new Error("Vault storage is not available."));
    }
    const run = async () => {
      if (seq < savedSeq) {
        console.log("[auth] Skipped saving an outdated vault (newer data already saved).");
        return;
      }
      await window.LifeLedgerVaultStore.save(vault);
      savedSeq = seq;
      vaultMeta = vault;
      console.log("[auth] Vault saved locally.");
      triggerDriveUpload(vault);
    };
    const p = vaultSaveChain.then(run, run);
    vaultSaveChain = p.catch(() => {});
    return p;
  }

  async function buildVault(password, innerPayload, existingSalt = null, existingKey = null) {
    const salt = existingSalt || randomBytes(16);
    const key = existingKey || await deriveAesKey(password, salt);
    const { iv, ciphertext, compressed } = await encryptJson(key, innerPayload);
    return {
      v: 1,
      salt: bytesToBase64(salt),
      iv,
      ciphertext,
      compressed: compressed || false,
      updatedAt: new Date().toISOString(),
      entryCount: countEntries(innerPayload?.data),
    };
  }

  const remoteKeyCache = new Map();
  async function openVault(password, vault) {
    const salt = base64ToBytes(vault.salt);
    const key = remoteKeyCache.get(vault.salt) || await deriveAesKey(password, salt);
    return decryptJson(key, vault.iv, vault.ciphertext, vault.compressed || false);
  }

  function migrateLegacyPlaintext() {
    try {
      const legacy = localStorage.getItem("lifeLedgerData:v1");
      if (!legacy) return null;
      return JSON.parse(legacy);
    } catch {
      return null;
    }
  }

  function showGate(view) {
    document.getElementById("authGate")?.classList.toggle("hidden", view === "app");
    document.getElementById("appShell")?.classList.toggle("hidden", view !== "app");
    document.body.classList.toggle("auth-locked", view !== "app");
  }

  function setAuthMessage(elId, text, isError) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("auth-error", Boolean(isError && text));
  }

  function showAuthPanel(panel) {
    document.querySelectorAll("[data-auth-panel]").forEach((node) => {
      node.hidden = node.dataset.authPanel !== panel;
    });
  }

  async function persistAppData(data) {
    if (!unlockedPayload) throw new Error("Not unlocked");
    console.log("[auth.js] Persisting updated app data to storage...");
    const Engine = window.LifeLedgerSyncEngine;
    const seq = ++dataSeq;
    // The app hands us its live (mutated-in-place) state object, so diff against a
    // private snapshot of what we persisted last time.
    const snapshot = cloneJson(data);
    if (Engine) {
      unlockedPayload.sync = Engine.stamp(unlockedPayload.data, snapshot, unlockedPayload.sync, nextStampMs());
    }
    unlockedPayload.data = snapshot;
    const password = unlockedPayload._sessionPassword;
    const salt = unlockedPayload._salt;
    const sessionKey = unlockedPayload._sessionKey;
    if (!(password || sessionKey) || !vaultMeta) throw new Error("Session expired — sign in again");
    const vault = await buildVault(
      password,
      vaultInnerPayload(unlockedPayload.data, unlockedPayload.totpSecret, unlockedPayload.sync),
      salt,
      sessionKey
    );
    await saveVaultFile(vault);
    window.LifeLedgerSync?.markDirty();
    console.log("[auth.js] App data persistence completed successfully.");
  }

  /**
   * Merge another device's state into this device. The merge itself is one synchronous step that
   * starts from the app's LIVE data (so an edit made while the remote copy was being fetched or
   * decrypted can never be lost), and only then is the result persisted. Returns
   * {data, meta, vault, remoteBehind} for the sync client.
   */
  async function mergeRemoteIntoLive(remote, opts = {}) {
    const Engine = window.LifeLedgerSyncEngine;
    const app = window.LifeLedgerApp;
    const password = unlockedPayload._sessionPassword;

    // ── synchronous: no await between reading live data and replacing it ──
    const seq = ++dataSeq;
    const live = cloneJson(app?.getState?.() ?? unlockedPayload.data);
    const liveMeta = Engine.stamp(unlockedPayload.data, live, unlockedPayload.sync, nextStampMs());
    const merged = Engine.merge({ data: live, meta: liveMeta }, remote, Date.now());
    const liveChanged = !Engine.dataEquals(merged.data, live);
    const remoteBehind = !Engine.dataEquals(merged.data, remote.data);
    unlockedPayload.data = cloneJson(merged.data);
    unlockedPayload.sync = merged.meta;
    if (liveChanged && !opts.quiet) {
      app?.applyRemoteData?.(cloneJson(merged.data));
      rebaseline();
    }
    const snapshotData = unlockedPayload.data;
    // ── asynchronous: persist (ordered, newest data wins) ──
    const vault = await buildVault(
      password,
      vaultInnerPayload(snapshotData, unlockedPayload.totpSecret, merged.meta),
      unlockedPayload._salt,
      unlockedPayload._sessionKey
    );
    await saveVaultFile(vault, seq);
    return { data: snapshotData, meta: merged.meta, vault, remoteBehind, liveChanged };
  }

  async function decryptRemoteVault(remoteVault) {
    const password = unlockedPayload._sessionPassword;
    const cacheKey = remoteVault.salt;
    let key = remoteKeyCache.get(cacheKey);
    if (!key) {
      // A vault with another salt means the password was changed elsewhere; the remembered key cannot open it
      if (!password) throw new Error("Session expired — sign in again");
      key = await deriveAesKey(password, base64ToBytes(remoteVault.salt));
      remoteKeyCache.set(cacheKey, key);
    }
    return decryptJson(key, remoteVault.iv, remoteVault.ciphertext, remoteVault.compressed || false);
  }

  function startGatewaySync() {
    const Sync = window.LifeLedgerSync;
    if (!Sync) return;
    Sync.init({
      isReady: () => Boolean(unlockedPayload && vaultMeta),
      getPassword: () => unlockedPayload._sessionPassword,
      getToken: () => unlockedPayload._sessionToken,
      getLocal: () => ({
        data: unlockedPayload.data,
        meta: unlockedPayload.sync || window.LifeLedgerSyncEngine.emptyMeta(),
        vault: vaultMeta,
      }),
      beforeSync: () => window.LifeLedgerApp?.flushSave?.(),
      decryptVault: decryptRemoteVault,
      mergeRemote: mergeRemoteIntoLive,
    });
    if (!Sync.__wired) {
      Sync.__wired = true;
      Sync.onStatus((st) => updateGatewayBadge(st));
    }
    if (Sync.isConfigured()) Sync.start();
  }

  function updateGatewayBadge(st) {
    const badge = document.getElementById("topbarSyncStatus");
    if (!badge || !window.LifeLedgerSync?.isConfigured()) return;
    badge.style.display = "flex";
    badge.className = "sync-status " + (st.state === "synced" ? "synced" : st.state === "syncing" ? "syncing" : st.state === "off" ? "offline" : "failed");
    const iconEl = badge.querySelector(".sync-icon");
    const textEl = badge.querySelector(".sync-text");
    const label = {
      syncing: ["⟳", "Syncing…"],
      synced: ["✓", "Synced"],
      offline: ["○", "Offline — will sync"],
      error: ["⚠", "Sync issue (retrying)"],
      off: ["○", "Sync off"],
    }[st.state] || ["○", st.state];
    if (iconEl) iconEl.textContent = label[0];
    if (textEl) textEl.textContent = label[1];
    badge.title = st.detail || "";
  }

  // Background sync poller — metadata-only checks with exponential backoff
  let syncPollerTimer = null;
  const POLL_BASE_MS = 45 * 1000;     // 45 seconds when tab is active
  const POLL_MAX_MS = 3 * 60 * 1000;  // 3 minutes max when idle
  let pollBackoffMultiplier = 1;

  function getPollerInterval() {
    // When tab is hidden, increase interval progressively
    if (document.hidden) {
      pollBackoffMultiplier = Math.min(pollBackoffMultiplier * 2, POLL_MAX_MS / POLL_BASE_MS);
    } else {
      pollBackoffMultiplier = 1;
    }
    return Math.min(POLL_BASE_MS * pollBackoffMultiplier, POLL_MAX_MS);
  }

  function startSyncPoller() {
    stopSyncPoller();
    if (window.LifeLedgerSync?.isConfigured?.()) return; // gateway owns pulling; Drive is a write-only mirror
    if (!window.LifeLedgerDrive?.isConnected?.()) return;

    // Reset backoff on tab focus
    const resetBackoff = () => { pollBackoffMultiplier = 1; };
    document.addEventListener("visibilitychange", resetBackoff);

    const scheduleNext = () => {
      const interval = getPollerInterval();
      syncPollerTimer = setTimeout(runPoll, interval);
    };

    const runPoll = async () => {
      if (!unlockedPayload) { stopSyncPoller(); return; }

      // Check if we're on a slow/metered connection — skip polling if so
      try {
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (conn && (conn.saveData || conn.effectiveType === "slow-2g" || conn.effectiveType === "2g")) {
          console.log("[auth.js] Skipping poll — slow/metered connection detected.");
          scheduleNext();
          return;
        }
      } catch(e) {}

      try {
        // Lightweight metadata-only check (~200 bytes)
        const { changed, remoteMeta } = await window.LifeLedgerDrive.hasRemoteChanged();
        
        if (changed) {
          console.log("[auth.js] Background poll: remote vault changed, pulling...");
          const msg = await syncWithDrive(true); // full sync only when needed
          if (msg && (msg.includes("Merged") || msg.includes("pulled"))) {
            updateDriveBadge();
            markLastSynced();
            toastAuth("\u2713 " + msg);
            console.log("[auth.js] Background sync:", msg);
          } else if (msg && msg.includes("up to date")) {
            markLastSynced();
          }
        } else {
          // No change — just update the last-synced timestamp silently
          markLastSynced();
        }
      } catch (e) {
        console.warn("[auth.js] Background poll failed:", e.message);
      }

      scheduleNext();
    };

    // Store cleanup ref
    syncPollerTimer = { _resetBackoff: resetBackoff };
    scheduleNext();
  }

  function stopSyncPoller() {
    if (syncPollerTimer) {
      if (syncPollerTimer._resetBackoff) {
        document.removeEventListener("visibilitychange", syncPollerTimer._resetBackoff);
      }
      clearTimeout(syncPollerTimer);
      syncPollerTimer = null;
    }
    pollBackoffMultiplier = 1;
  }

  function unlockApp(inner, password, salt = null, key = null, extra = {}) {
    unlockedPayload = { 
      ...inner, 
      _sessionPassword: password,   // null when the session was restored from the remembered key (the password is not kept)
      _sessionToken: extra.token || null,
      _salt: salt,
      _sessionKey: key
    };
    if (key && salt) remoteKeyCache.set(bytesToBase64(salt), key);
    if (password) saveRemembered(password, key, salt);
    try {
      if (inner.gatewayUrl && !localStorage.getItem("lifeLedgerStockProxyUrl")) {
        localStorage.setItem("lifeLedgerStockProxyUrl", inner.gatewayUrl);
      }
    } catch { /* ignore */ }

    const loader = document.getElementById("appLoading");
    if (loader) {
      loader.classList.remove("hidden");
    }

    showGate("app");

    // Defer bootstrapping slightly to let the browser paint the loading spinner first
    setTimeout(() => {
      try {
        window.LifeLedgerApp?.bootstrap(cloneJson(inner.data));
        rebaseline();
      } finally {
        if (loader) {
          loader.classList.add("hidden");
        }
      }

      updateSyncStatusUI(window.LifeLedgerDrive?.hasLinkedDrive?.() ? "synced" : "offline");
      startGatewaySync();

      if (window.LifeLedgerDrive?.isConnected?.()) {
        // Skip redundant sync if Drive was already fetched recently during init/loadVaultFile
        const skipInitialSync = (Date.now() - lastDriveFetchTime) < 10000;

        if (!skipInitialSync) {
          const runSync = async () => {
            try {
              const msg = await syncWithDrive(true); // silent first run
              updateDriveBadge();
              markLastSynced();
              if (msg && (msg.includes("Merged") || msg.includes("pulled") || msg.includes("restored"))) {
                toastAuth("✓ " + msg);
              }
            } catch (error) {
              console.warn("Auto-sync on unlock failed:", error.message);
            }
          };

          // Slight delay so the UI can render first
          setTimeout(runSync, 300);
        } else {
          console.log("[auth.js] Skipping post-unlock sync — Drive was fetched", ((Date.now() - lastDriveFetchTime) / 1000).toFixed(1), "s ago.");
          updateDriveBadge();
          markLastSynced();
        }

        // Start polling for changes every 60 seconds
        setTimeout(startSyncPoller, 5000);
      }
    }, 50);
  }

  async function tryAutoUnlock() {
    if (!vaultMeta) return false;
    const R = window.LifeLedgerRemember;
    if (!R || typeof indexedDB === "undefined") { localStorage.removeItem(REMEMBER_KEY); return false; }
    try {
      const store = rememberStore();
      // An older version kept the password itself in plain text: convert it to the safe form and delete it.
      const legacyRaw = localStorage.getItem(REMEMBER_KEY);
      if (legacyRaw) {
        localStorage.removeItem(REMEMBER_KEY);
        const mig = await R.migrateLegacy(legacyRaw, async (pw) => {
          const salt = base64ToBytes(vaultMeta.salt);
          return { key: await deriveAesKey(pw, salt), salt: vaultMeta.salt, token: await window.LifeLedgerSync.deriveToken(pw) };
        }, Date.now());
        if (mig) { await store.put(mig.record); localStorage.setItem(REMEMBER_MARK, JSON.stringify(R.marker(mig.record))); }
      }
      const rec = await R.load(store, Date.now());
      if (!rec) { localStorage.removeItem(REMEMBER_MARK); return false; }
      if (rec.salt !== vaultMeta.salt) { await store.del(); localStorage.removeItem(REMEMBER_MARK); return false; }   // password changed elsewhere
      const salt = base64ToBytes(vaultMeta.salt);
      const inner = await decryptJson(rec.key, vaultMeta.iv, vaultMeta.ciphertext, vaultMeta.compressed || false);
      if (!inner?.data) return false;
      unlockApp(inner, null, salt, rec.key, { token: rec.token });
      return true;
    } catch {
      localStorage.removeItem(REMEMBER_MARK);
      try { await rememberStore().del(); } catch { /* nothing kept */ }
      return false;
    }
  }

  async function performRestore(msgId) {
    try {
      const clientId = window.LIFE_LEDGER_CONFIG?.GOOGLE_CLIENT_ID;
      if (!clientId || clientId.includes("YOUR_CLIENT_ID")) {
        throw new Error("Add your Google Client ID in config.js (see config.example.js).");
      }
      if (!window.LifeLedgerDrive?.loadVault) {
        throw new Error("Google Drive module not loaded.");
      }
      setAuthMessage(msgId, "Connecting to Google Drive…", false);
      const remote = await window.LifeLedgerDrive.loadVault();
      if (remote) {
        setAuthMessage(msgId, "Decrypting and loading data…", false);
        await window.LifeLedgerVaultStore.save(remote);
        vaultMeta = remote;
        if (remote.updatedAt) window.LifeLedgerDrive.updateCachedRemoteTime?.(remote.updatedAt);
        setAuthMessage(msgId, "Almost ready…", false);
        showAuthPanel("login");
        setAuthMessage("loginMessage", "Vault restored from Drive. Enter your password.", false);
        if (await tryAutoUnlock()) {
          toastAuth("Vault restored and unlocked.");
        }
      } else {
        setAuthMessage(msgId, "No vault file found on Drive yet.", true);
      }
    } catch (error) {
      setAuthMessage(msgId, error.message, true);
    }
  }

  /**
   * Sync with Drive = PULL from Drive.
   * Drive is the single source of truth.
   * - If remote vault exists → REPLACE local data entirely with remote data.
   * - If no remote vault → push local to Drive (first-time setup).
   * - NO merging. No combining. Clean replace.
   */
  async function syncWithDrive(silent = true) {
    if (!window.LifeLedgerDrive?.hasLinkedDrive?.()) {
      return "Not synced: Google Drive not connected.";
    }

    // Do NOT flush pending saves — we're about to replace local with Drive data anyway.
    // Also do NOT wait for background uploads — cancel them, Drive data wins.
    nextUploadVault = null; // Cancel any queued upload

    updateSyncStatusUI("syncing");

    try {
      if (!window.LifeLedgerDrive?.isConnected()) {
        if (silent) {
          updateSyncStatusUI("failed");
          return "Not synced: Google Drive not connected.";
        }
        await window.LifeLedgerDrive.connect();
      }

      const remoteVault = await window.LifeLedgerDrive.loadVault({ silent });

      // --- Case 1: No remote vault on Drive ---
      if (!remoteVault) {
        if (vaultMeta) {
          // First time: push local vault to Drive
          await window.LifeLedgerDrive.saveVault(vaultMeta, { silent });
          window.LifeLedgerDrive.updateCachedRemoteTime?.(vaultMeta.updatedAt);
          hasSyncedThisSession = true;
          updateSyncStatusUI("synced");
          return "Synced: Local vault pushed to Google Drive (first time setup).";
        }
        throw new Error("No vault found to sync.");
      }

      // --- Case 2: Vault is locked (not unlocked yet) ---
      if (!vaultMeta) {
        await window.LifeLedgerVaultStore.save(remoteVault);
        vaultMeta = remoteVault;
        hasSyncedThisSession = true;
        updateSyncStatusUI("synced");
        return "Synced: Vault restored from Google Drive.";
      }

      // --- Case 3: Vault is unlocked — MERGE remote data into local ---
      if (unlockedPayload) {
        const password = unlockedPayload._sessionPassword;
        try {
          const inner = await openVault(password, remoteVault);
          if (inner && inner.data) {
            const remoteData = inner.data;
            const localCount = countEntries(unlockedPayload.data);
            const remoteCount = countEntries(remoteData);

            // Check if content is actually different
            const identical = window.LifeLedgerSyncEngine.dataEquals(unlockedPayload.data, remoteData);

            if (identical) {
              // Data is identical — just accept remote timestamp
              window.LifeLedgerDrive.updateCachedRemoteTime?.(remoteVault.updatedAt);
              hasSyncedThisSession = true;
              console.log(`[auth.js] Sync: content identical (${localCount} entries). Accepted remote timestamp.`);
              updateSyncStatusUI("synced");
              return `Synced: Already up to date (${localCount} entries).`;
            }

            // Merge record-by-record (never wholesale replace), from the live data.
            hasSyncedThisSession = true;
            await mergeRemoteIntoLive({ data: remoteData, meta: inner.sync || window.LifeLedgerSyncEngine.emptyMeta() });
            window.LifeLedgerDrive.updateCachedRemoteTime?.(remoteVault.updatedAt);
            hasSyncedThisSession = true;
            console.log(`[auth.js] Sync PULL: merged Drive (${remoteCount}) into local (${localCount}).`);
            updateSyncStatusUI("synced");
            return `Synced: Pulled ${remoteCount} entries from Google Drive.`;
          } else {
            throw new Error("Invalid remote vault structure.");
          }
        } catch (e) {
          updateSyncStatusUI("failed");
          if (e.message?.includes("Invalid remote vault")) throw e;
          throw new Error("Google Drive vault couldn't be decrypted with your current password. Please sign out and log back in.");
        }
      } else {
        // Locked — just accept remote vault metadata
        vaultMeta = remoteVault;
        await window.LifeLedgerVaultStore.save(remoteVault);
        hasSyncedThisSession = true;
        updateSyncStatusUI("synced");
        return "Synced: Updated local vault from Google Drive. Unlock to view.";
      }
    } catch (err) {
      updateSyncStatusUI("failed");
      throw err;
    }
  }

  /**
   * Force-push current local vault data to Google Drive.
   * This OVERWRITES whatever is on Drive with the current local state.
   * Use when you want to ensure Drive has exactly what you see locally.
   */
  async function forcePushToDrive() {
    if (!window.LifeLedgerDrive?.hasLinkedDrive?.()) {
      throw new Error("Google Drive not connected. Link Drive first.");
    }
    if (!unlockedPayload) {
      throw new Error("Vault is locked. Unlock first to push data.");
    }

    // Flush any pending local saves first
    if (window.LifeLedgerApp?.flushSave) {
      await window.LifeLedgerApp.flushSave();
    }

    // Wait for any in-flight background uploads to finish
    while (activeUploadPromise || nextUploadVault) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    updateSyncStatusUI("syncing");

    try {
      if (!window.LifeLedgerDrive?.isConnected()) {
        await window.LifeLedgerDrive.connect();
      }

      // Rebuild the vault with a FRESH timestamp so it's always "newer"
      const password = unlockedPayload._sessionPassword;
      const salt = unlockedPayload._salt;
      const sessionKey = unlockedPayload._sessionKey;
      const inner = vaultInnerPayload(unlockedPayload.data, unlockedPayload.totpSecret, unlockedPayload.sync);
      const vault = await buildVault(password, inner, salt, sessionKey);

      // Save locally (updates vaultMeta timestamp)
      await window.LifeLedgerVaultStore.save(vault);
      vaultMeta = vault;

      // Force upload to Drive — no merge, no comparison
      await window.LifeLedgerDrive.saveVault(vault, { silent: false });
      window.LifeLedgerDrive.updateCachedRemoteTime?.(vault.updatedAt);

      const entryCount = countEntries(unlockedPayload.data);
      console.log(`[auth.js] Force-pushed ${entryCount} entries to Google Drive.`);
      hasSyncedThisSession = true; // Enable auto-uploads for subsequent saves this session
      updateDriveBadge();
      markLastSynced();
      updateSyncStatusUI("synced");
      return `Pushed to Drive: ${entryCount} entries uploaded successfully.`;
    } catch (err) {
      updateSyncStatusUI("failed");
      throw err;
    }
  }

  const LifeLedgerAuth = {
    /** Opens a file sealed with the vault's own key and salt (the card line items kept in Drive). Rejects when it was sealed with another key. */
    async openSideFile(sealed) {
      if (!sealed || !sealed.salt || !sealed.iv || !sealed.ciphertext) throw new Error("This is not a Life Ledger data file.");
      if (!vaultMeta || sealed.salt !== vaultMeta.salt) throw new Error("This file was made with a different vault password. Make it again with the loader.");
      return decryptRemoteVault(sealed);
    },

    isConfigured() {
      return Boolean(vaultMeta);
    },

    isUnlocked() {
      return Boolean(unlockedPayload && readSession());
    },

    getAppData() {
      return unlockedPayload?.data ?? null;
    },

    async init() {
      const statusEl = document.getElementById("loginMessage");
      if (statusEl) statusEl.textContent = "Loading your vault…";

      vaultMeta = await loadVaultFile();
      const legacy = migrateLegacyPlaintext();

      if (!vaultMeta) {
        showGate("auth");
        // If there's a known Drive link, show the restore panel (not setup)
        if (window.LifeLedgerDrive?.hasLinkedDrive?.()) {
          showAuthPanel("restore");
          setAuthMessage(
            "restoreMessage",
            "Your vault is on Google Drive. Restore it to continue.",
            false
          );
        } else if (legacy) {
          showAuthPanel("setup");
          setAuthMessage(
            "setupHint",
            "Existing data on this device will be encrypted and moved into your vault on setup.",
            false
          );
        } else {
          // No local vault, no Drive link → show restore panel with both options
          showAuthPanel("restore");
          setAuthMessage(
            "restoreMessage",
            "",
            false
          );
        }
        return;
      }

      showGate("auth");
      showAuthPanel("login");
      setAuthMessage("loginMessage", "Enter your password to unlock.", false);

      if (await tryAutoUnlock()) {
        toastAuth("Welcome back — vault unlocked.");
        return;
      }

      if (readSession() && !localStorage.getItem(REMEMBER_MARK)) {
        setAuthMessage("loginMessage", "Session ended. Enter your password (same one as before).", false);
      }
    },

    async completeSetup(password, confirmPassword) {
      if (password.length < 10) throw new Error("Use at least 10 characters for your password.");
      if (password !== confirmPassword) throw new Error("Passwords do not match.");

      const legacy = migrateLegacyPlaintext();
      const inner = vaultInnerPayload(
        legacy || window.LifeLedgerApp?.defaultData?.() || {},
        null
      );
      const salt = randomBytes(16);
      const key = await deriveAesKey(password, salt);
      const vault = await buildVault(password, inner, salt, key);
      await saveVaultFile(vault);
      if (legacy) localStorage.removeItem("lifeLedgerData:v1");

      unlockApp(inner, password, salt, key);
    },

    async login(password) {
      if (!vaultMeta) throw new Error("No vault found. Create an account first.");
      let inner;
      let salt;
      let key;
      try {
        salt = base64ToBytes(vaultMeta.salt);
        key = await deriveAesKey(password, salt);
        inner = await decryptJson(key, vaultMeta.iv, vaultMeta.ciphertext, vaultMeta.compressed || false);
      } catch {
        throw new Error("Wrong password or corrupted vault.");
      }
      if (!inner?.data) throw new Error("Vault format is invalid.");
      unlockApp(inner, password, salt, key);
    },

    async saveAppData(data) {
      await persistAppData(data);
    },

    logout() {
      stopSyncPoller();
      window.LifeLedgerSync?.reset();
      clearSession();
      unlockedPayload = null;
      showGate("auth");
      showAuthPanel("login");
      setAuthMessage("loginMessage", "Signed out. Enter your password to unlock.", false);
    },

    async connectDriveAndSync() {
      if (!window.LifeLedgerDrive) throw new Error("Google Drive module not loaded.");
      await window.LifeLedgerDrive.connect();
      await syncWithDrive(false);
      return window.LifeLedgerDrive.isConnected();
    },

    async pushToDrive() {
      return forcePushToDrive();
    },

    driveStatus() {
      return window.LifeLedgerDrive?.status?.() || { connected: false };
    },
  };

  function bindAuthUi() {
    document.getElementById("createVaultButton")?.addEventListener("click", async () => {
      const password = document.getElementById("setupPassword")?.value || "";
      const confirm = document.getElementById("setupPasswordConfirm")?.value || "";
      try {
        await LifeLedgerAuth.completeSetup(password, confirm);
        toastAuth("Vault created and saved on this device.");
      } catch (error) {
        setAuthMessage("setupMessage", error.message, true);
      }
    });

    document.getElementById("loginButton")?.addEventListener("click", async () => {
      const password = document.getElementById("loginPassword")?.value || "";
      try {
        await LifeLedgerAuth.login(password);
      } catch (error) {
        setAuthMessage("loginMessage", error.message, true);
      }
    });

    document.querySelectorAll("#logoutButton, #settingsLogoutButton").forEach(btn => {
      btn.addEventListener("click", () => LifeLedgerAuth.logout());
    });

    document.querySelectorAll("#connectDriveButton, #settingsConnectDriveButton").forEach(btn => {
      btn.addEventListener("click", async () => {
        try {
          await LifeLedgerAuth.connectDriveAndSync();
          updateDriveBadge();
          toastAuth("Google Drive connected. Changes sync automatically.");
        } catch (error) {
          toastAuth(error.message);
        }
      });
    });

    document.getElementById("restoreDriveButton")?.addEventListener("click", () => {
      performRestore("loginMessage");
    });

    document.getElementById("setupRestoreDriveButton")?.addEventListener("click", () => {
      performRestore("setupMessage");
    });

    document.getElementById("restoreFromDriveButton")?.addEventListener("click", () => {
      performRestore("restoreMessage");
    });

    document.getElementById("goToSetupButton")?.addEventListener("click", () => {
      showAuthPanel("setup");
    });

    document.getElementById("goToRestoreButton")?.addEventListener("click", () => {
      showAuthPanel("restore");
    });

    document.querySelectorAll("#syncDriveButton, #settingsSyncDriveButton").forEach(btn => {
      btn.addEventListener("click", async () => {
        const btns = document.querySelectorAll("#syncDriveButton, #settingsSyncDriveButton");
        btns.forEach(b => {
          b.disabled = true;
          b.textContent = "Pulling…";
        });
        try {
          const msg = await syncWithDrive(false);
          updateDriveBadge();
          markLastSynced();
          toastAuth(msg);
        } catch (error) {
          console.warn(error);
          toastAuth(error.message);
        } finally {
          btns.forEach(b => {
            b.disabled = false;
            b.textContent = "⟳ Pull from Drive";
          });
        }
      });
    });

    // Push to Drive buttons — force-upload local data
    document.querySelectorAll("#pushToDriveButton, #settingsPushToDriveButton").forEach(btn => {
      btn.addEventListener("click", async () => {
        const btns = document.querySelectorAll("#pushToDriveButton, #settingsPushToDriveButton");
        btns.forEach(b => {
          b.disabled = true;
          b.textContent = "Pushing…";
        });
        try {
          const msg = await forcePushToDrive();
          updateDriveBadge();
          markLastSynced();
          toastAuth(msg);
        } catch (error) {
          console.warn(error);
          toastAuth(error.message);
        } finally {
          btns.forEach(b => {
            b.disabled = false;
            b.textContent = "☁↑ Push to Drive";
          });
        }
      });
    });

    document.getElementById("topbarSyncStatus")?.addEventListener("click", () => {
      if (currentSyncState === "failed") {
        const syncBtn = document.getElementById("syncDriveButton");
        if (syncBtn && !syncBtn.disabled) {
          syncBtn.click();
        }
      }
    });

    document.querySelectorAll("#loginPassword, #setupPassword, #setupPasswordConfirm, #restorePassword").forEach((input) => {
      input.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        const panel = document.querySelector("[data-auth-panel]:not([hidden])")?.dataset.authPanel;
        if (panel === "login") document.getElementById("loginButton")?.click();
        if (panel === "setup") document.getElementById("createVaultButton")?.click();
        if (panel === "restore") document.getElementById("restoreFromDriveButton")?.click();
      });
    });
  }

  function toastAuth(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastAuth.timeout);
    toastAuth.timeout = setTimeout(() => el.classList.remove("show"), 3200);
  }

  function updateDriveBadge() {
    const badges = document.querySelectorAll("#driveStatusBadge, #settingsDriveStatusBadge");
    const { connected } = LifeLedgerAuth.driveStatus();
    badges.forEach(badge => {
      badge.textContent = connected ? "Drive linked ✓" : "Drive offline";
      badge.classList.toggle("good", connected);
    });
  }

  function markLastSynced() {
    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const dateStr = now.toLocaleDateString([], { month: "short", day: "numeric" });
      const label = document.getElementById("lastSyncedLabel");
      const timeEl = document.getElementById("lastSyncedTime");
      if (label) label.style.display = "";
      if (timeEl) timeEl.textContent = `${dateStr}, ${timeStr}`;
      // Persist so page reload shows correct time
      localStorage.setItem("lifeLedgerLastSync", now.toISOString());
    } catch (e) {}
  }

  function restoreLastSyncedLabel() {
    try {
      const raw = localStorage.getItem("lifeLedgerLastSync");
      if (!raw) return;
      const d = new Date(raw);
      const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const dateStr = d.toLocaleDateString([], { month: "short", day: "numeric" });
      const label = document.getElementById("lastSyncedLabel");
      const timeEl = document.getElementById("lastSyncedTime");
      if (label) label.style.display = "";
      if (timeEl) timeEl.textContent = `${dateStr}, ${timeStr}`;
    } catch (e) {}
  }

  window.LifeLedgerAuth = LifeLedgerAuth;

  document.addEventListener("DOMContentLoaded", async () => {
    bindAuthUi();
    restoreLastSyncedLabel();
    await LifeLedgerAuth.init();
    updateDriveBadge();
  });
})();
