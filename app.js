document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "contracts";
  const API_KEY_STORAGE = "openai_api_key";

  // ===== DOM =====
  const navBtns = document.querySelectorAll("[data-page]");
  const pages = document.querySelectorAll(".page");
  const btnSave = document.getElementById("btnSave");
  const btnClear = document.getElementById("btnClear");
  const searchInput = document.getElementById("searchInput");
  const contractTbody = document.getElementById("contractTbody");
  const contractCount = document.getElementById("contractCount");
  const tableWrap = document.querySelector(".table-wrap");
  const emptyState = document.getElementById("emptyState");
  const modalOverlay = document.getElementById("modalOverlay");
  const modalClose = document.getElementById("modalClose");
  const modalContent = document.getElementById("modalContent");
  const editModalOverlay = document.getElementById("editModalOverlay");
  const editModalClose = document.getElementById("editModalClose");
  const editModalBody = document.getElementById("editModalBody");
  const btnEditCancel = document.getElementById("btnEditCancel");
  const btnEditSave = document.getElementById("btnEditSave");

  // AI / Voice DOM
  const apiKeyInput = document.getElementById("apiKeyInput");
  const btnToggleKey = document.getElementById("btnToggleKey");
  const iconEye = document.getElementById("iconEye");
  const iconEyeOff = document.getElementById("iconEyeOff");
  const btnSaveKey = document.getElementById("btnSaveKey");
  const keyStatus = document.getElementById("keyStatus");
  const btnMic = document.getElementById("btnMic");
  const voiceStatus = document.getElementById("voiceStatus");
  const voiceTranscript = document.getElementById("voiceTranscript");
  const btnAiParse = document.getElementById("btnAiParse");
  const btnVoiceClear = document.getElementById("btnVoiceClear");
  const aiProgress = document.getElementById("aiProgress");

  const fields = [
    "contractDate",
    "sellerName", "sellerZip", "sellerPrefecture", "sellerCity", "sellerStreet", "sellerPhone",
    "buyerName", "buyerZip", "buyerPrefecture", "buyerCity", "buyerStreet", "buyerPhone",
    "propertyPrefecture", "propertyCity", "propertyStreet",
    "landArea", "buildingArea", "buildingAge", "layout", "structure", "floors",
    "salePrice", "deposit", "remainingPrice", "depositDeadline", "remainingDeadline", "paymentTerms",
    "deliveryDate", "deliveryMethod", "deliveryNotes",
    "transferDate", "registrationCost", "judicialScrivener", "transferNotes",
  ];

  let editingId = null;
  let recognition = null;
  let isRecording = false;
  let transcriptText = "";

  // ========================================
  //  API Key Management
  // ========================================
  function loadApiKey() {
    return localStorage.getItem(API_KEY_STORAGE) || "";
  }

  function saveApiKey(key) {
    localStorage.setItem(API_KEY_STORAGE, key);
  }

  (function initApiKey() {
    const saved = loadApiKey();
    if (saved) {
      apiKeyInput.value = saved;
      keyStatus.textContent = "保存済み";
    }
  })();

  btnToggleKey.addEventListener("click", () => {
    const isPassword = apiKeyInput.type === "password";
    apiKeyInput.type = isPassword ? "text" : "password";
    iconEye.style.display = isPassword ? "" : "none";
    iconEyeOff.style.display = isPassword ? "none" : "";
  });

  btnSaveKey.addEventListener("click", () => {
    const key = apiKeyInput.value.trim();
    if (!key) {
      keyStatus.textContent = "キーを入力してください";
      keyStatus.style.color = "#f87171";
      return;
    }
    saveApiKey(key);
    apiKeyInput.type = "password";
    iconEye.style.display = "none";
    iconEyeOff.style.display = "";
    keyStatus.textContent = "保存しました";
    keyStatus.style.color = "#4ade80";
    setTimeout(() => { keyStatus.textContent = "保存済み"; }, 2000);
  });

  // ========================================
  //  Speech Recognition (Web Speech API)
  // ========================================
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  function initSpeechRecognition() {
    if (!SpeechRecognition) return null;
    const rec = new SpeechRecognition();
    rec.lang = "ja-JP";
    rec.continuous = true;
    rec.interimResults = true;

    let finalTranscript = "";

    rec.onstart = () => {
      isRecording = true;
      btnMic.classList.add("recording");
      voiceStatus.textContent = "録音中...話してください";
      voiceStatus.className = "voice-status recording";
    };

    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalTranscript += t;
        } else {
          interim += t;
        }
      }
      transcriptText = finalTranscript;
      const display = finalTranscript + (interim ? `<span style="color:#8888a8">${interim}</span>` : "");
      voiceTranscript.innerHTML = display || "ここに音声認識結果が表示されます...";
      voiceTranscript.classList.toggle("has-text", !!(finalTranscript || interim));
      btnAiParse.disabled = !finalTranscript.trim();
    };

    rec.onend = () => {
      isRecording = false;
      btnMic.classList.remove("recording");
      if (finalTranscript.trim()) {
        voiceStatus.textContent = "録音完了 — 「AIで自動入力」を押してください";
        voiceStatus.className = "voice-status";
      } else {
        voiceStatus.textContent = "待機中";
        voiceStatus.className = "voice-status";
      }
    };

    rec.onerror = (e) => {
      isRecording = false;
      btnMic.classList.remove("recording");
      if (e.error === "not-allowed") {
        voiceStatus.textContent = "マイクの使用が許可されていません";
      } else {
        voiceStatus.textContent = `エラー: ${e.error}`;
      }
      voiceStatus.className = "voice-status";
    };

    btnMic.addEventListener("click", () => {
      if (isRecording) {
        rec.stop();
      } else {
        finalTranscript = transcriptText;
        rec.start();
      }
    });

    return rec;
  }

  if (SpeechRecognition) {
    recognition = initSpeechRecognition();
  } else {
    btnMic.disabled = true;
    voiceStatus.textContent = "このブラウザは音声認識に対応していません";
  }

  btnVoiceClear.addEventListener("click", () => {
    transcriptText = "";
    voiceTranscript.innerHTML = "ここに音声認識結果が表示されます...";
    voiceTranscript.classList.remove("has-text");
    btnAiParse.disabled = true;
    voiceStatus.textContent = "待機中";
    voiceStatus.className = "voice-status";
  });

  // ========================================
  //  AI Parse (OpenAI GPT)
  // ========================================
  btnAiParse.addEventListener("click", () => {
    const key = loadApiKey();
    if (!key) {
      showToast("OpenAI APIキーを設定してください", true);
      return;
    }
    if (!transcriptText.trim()) {
      showToast("音声テキストがありません", true);
      return;
    }
    parseWithAI(transcriptText.trim(), key);
  });

  async function parseWithAI(text, apiKey) {
    aiProgress.style.display = "flex";
    btnAiParse.disabled = true;
    voiceStatus.textContent = "AIが解析中...";
    voiceStatus.className = "voice-status processing";

    const systemPrompt = `あなたは不動産売買契約書の情報を抽出するAIアシスタントです。
ユーザーが話した内容から、以下のフィールドに該当する情報を抽出してJSON形式で返してください。

【重要な数値変換ルール】
- 金額は必ず数値（整数）に変換してください。例:
  - "500万" → 5000000
  - "500万円" → 5000000
  - "5000万" → 50000000
  - "1億" → 100000000
  - "1億5000万" → 150000000
  - "3億2000万円" → 320000000
  - "2千万" → 20000000
  - "100万" → 1000000
- 面積は数値のみ（単位なし）: "150平米" → 150, "120.5㎡" → 120.5
- 築年数は数値のみ: "築15年" → 15
- 階数は数値のみ: "2階建て" → 2
- 日付はYYYY-MM-DD形式にしてください。「令和7年3月15日」→ "2025-03-15"、「来月」など曖昧な表現は空文字にしてください。

【フィールド一覧】
{
  "contractDate": "契約日 (YYYY-MM-DD)",
  "sellerName": "売主の氏名・法人名",
  "sellerZip": "売主の郵便番号",
  "sellerPrefecture": "売主の都道府県",
  "sellerCity": "売主の市区町村",
  "sellerStreet": "売主の番地・建物名",
  "sellerPhone": "売主の電話番号",
  "buyerName": "買主の氏名・法人名",
  "buyerZip": "買主の郵便番号",
  "buyerPrefecture": "買主の都道府県",
  "buyerCity": "買主の市区町村",
  "buyerStreet": "買主の番地・建物名",
  "buyerPhone": "買主の電話番号",
  "propertyPrefecture": "物件の都道府県",
  "propertyCity": "物件の市区町村",
  "propertyStreet": "物件の番地",
  "landArea": "土地面積(数値のみ)",
  "buildingArea": "建物面積(数値のみ)",
  "buildingAge": "築年数(数値のみ)",
  "layout": "間取り (例: 4LDK)",
  "structure": "構造 (木造/鉄骨造/鉄筋コンクリート造/鉄骨鉄筋コンクリート造/軽量鉄骨造/その他 のいずれか)",
  "floors": "階数(数値のみ)",
  "salePrice": "売買代金(数値のみ)",
  "deposit": "手付金(数値のみ)",
  "remainingPrice": "残代金(数値のみ)",
  "depositDeadline": "手付金支払期日 (YYYY-MM-DD)",
  "remainingDeadline": "残代金支払期日 (YYYY-MM-DD)",
  "paymentTerms": "支払い条件の備考",
  "deliveryDate": "引渡し日 (YYYY-MM-DD)",
  "deliveryMethod": "引渡し方法 (現状有姿/更地渡し/リフォーム後/その他 のいずれか)",
  "deliveryNotes": "引渡しの備考",
  "transferDate": "所有権移転日 (YYYY-MM-DD)",
  "registrationCost": "登記費用負担 (買主負担/売主負担/折半 のいずれか)",
  "judicialScrivener": "司法書士名",
  "transferNotes": "所有権移転の特記事項"
}

テキストに含まれない情報のフィールドは空文字 "" にしてください。
JSONのみを返し、それ以外のテキストは含めないでください。`;

    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: text },
          ],
          temperature: 0.1,
          max_tokens: 2000,
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const msg = errBody?.error?.message || `APIエラー (${res.status})`;
        throw new Error(msg);
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content || "";

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("AIの応答からJSONを取得できませんでした");

      const parsed = JSON.parse(jsonMatch[0]);
      applyParsedData(parsed);

      voiceStatus.textContent = "フォームに自動入力しました";
      voiceStatus.className = "voice-status";
      showToast("AIによる自動入力が完了しました");
    } catch (err) {
      showToast(`AI解析エラー: ${err.message}`, true);
      voiceStatus.textContent = "解析に失敗しました";
      voiceStatus.className = "voice-status";
    } finally {
      aiProgress.style.display = "none";
      btnAiParse.disabled = !transcriptText.trim();
    }
  }

  function applyParsedData(parsed) {
    let filledCount = 0;
    fields.forEach((fieldId) => {
      const val = parsed[fieldId];
      if (val === undefined || val === null || val === "") return;

      const el = document.getElementById(fieldId);
      if (!el) return;

      const strVal = String(val);
      el.value = strVal;
      filledCount++;

      el.classList.add("ai-filled");
      setTimeout(() => el.classList.remove("ai-filled"), 2500);
    });

    if (filledCount === 0) {
      showToast("入力可能な情報が見つかりませんでした", true);
    }
  }

  // ========================================
  //  Contract Data
  // ========================================
  function loadContracts() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveContracts(contracts) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contracts));
  }

  // ===== Navigation =====
  function switchPage(pageId) {
    pages.forEach((p) => p.classList.remove("active"));
    navBtns.forEach((b) => b.classList.remove("active"));
    const target = document.getElementById(`page-${pageId}`);
    if (target) target.classList.add("active");
    navBtns.forEach((b) => {
      if (b.dataset.page === pageId) b.classList.add("active");
    });
    if (pageId === "list") renderList();
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-page]");
    if (btn) switchPage(btn.dataset.page);
  });

  // ===== Form =====
  function getFormData() {
    const data = {};
    fields.forEach((id) => {
      const el = document.getElementById(id);
      data[id] = el ? el.value.trim() : "";
    });
    return data;
  }

  function clearForm() {
    fields.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
  }

  function validateForm(data) {
    if (!data.sellerName) return "売主の氏名を入力してください";
    if (!data.buyerName) return "買主の氏名を入力してください";
    if (!data.contractDate) return "契約日を入力してください";
    return null;
  }

  // ===== Save =====
  btnSave.addEventListener("click", () => {
    const data = getFormData();
    const error = validateForm(data);
    if (error) {
      showToast(error, true);
      return;
    }
    data.id = Date.now().toString();
    data.createdAt = new Date().toISOString();
    const contracts = loadContracts();
    contracts.unshift(data);
    saveContracts(contracts);
    showToast("契約書を保存しました");
    clearForm();
    switchPage("list");
  });

  btnClear.addEventListener("click", () => {
    if (confirm("入力内容をクリアしますか？")) {
      clearForm();
      showToast("クリアしました");
    }
  });

  // ===== Formatting =====
  function formatDate(dateStr) {
    if (!dateStr) return "—";
    const d = new Date(dateStr + "T00:00:00");
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  }

  function formatPrice(val) {
    if (!val) return "—";
    const num = Number(val);
    if (isNaN(num)) return val;
    return num.toLocaleString("ja-JP");
  }

  function buildLocation(c) {
    return [c.propertyPrefecture, c.propertyCity, c.propertyStreet].filter(Boolean).join(" ") || "—";
  }

  function buildAddress(prefix, c) {
    return [c[prefix + "Prefecture"], c[prefix + "City"], c[prefix + "Street"]].filter(Boolean).join(" ") || "—";
  }

  // ===== List Rendering =====
  function renderList(filter) {
    const keyword = (filter ?? searchInput.value).toLowerCase();
    let contracts = loadContracts();

    if (keyword) {
      contracts = contracts.filter((c) => {
        const text = [
          c.sellerName, c.buyerName,
          c.propertyPrefecture, c.propertyCity, c.propertyStreet,
          c.salePrice, c.layout, c.structure,
        ].join(" ").toLowerCase();
        return text.includes(keyword);
      });
    }

    contractCount.textContent = `${contracts.length} 件`;

    if (contracts.length === 0) {
      tableWrap.style.display = "none";
      emptyState.style.display = "";
      emptyState.querySelector("p").textContent =
        keyword ? "検索結果が見つかりません" : "保存された契約書はありません";
      const createBtn = emptyState.querySelector("[data-page]");
      if (createBtn) createBtn.style.display = keyword ? "none" : "";
      return;
    }

    tableWrap.style.display = "";
    emptyState.style.display = "none";

    const total = contracts.length;
    contractTbody.innerHTML = contracts
      .map((c, i) => {
        const no = String(total - i).padStart(4, "0");
        const loc = buildLocation(c);
        const area = c.landArea ? `${c.landArea} ㎡` : "—";
        const price = c.salePrice ? `${formatPrice(c.salePrice)} 円` : "—";
        return `<tr>
          <td class="td-no">${no}</td>
          <td>${formatDate(c.contractDate)}</td>
          <td>${esc(c.sellerName)}</td>
          <td>${esc(c.buyerName)}</td>
          <td class="td-location" title="${esc(loc)}">${esc(loc)}</td>
          <td class="td-area">${esc(area)}</td>
          <td class="td-price">${esc(price)}</td>
          <td>${formatDate(c.deliveryDate)}</td>
          <td class="td-actions">
            <button class="btn btn-sm btn-view" data-view="${c.id}">詳細</button>
            <button class="btn btn-sm btn-edit" data-edit="${c.id}">編集</button>
            <button class="btn btn-sm btn-danger" data-delete="${c.id}">削除</button>
          </td>
        </tr>`;
      })
      .join("");
  }

  searchInput.addEventListener("input", () => renderList());

  // ===== Table Actions =====
  document.getElementById("contractTable").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.view) openDetail(btn.dataset.view);
    if (btn.dataset.edit) openEdit(btn.dataset.edit);
    if (btn.dataset.delete) deleteContract(btn.dataset.delete);
  });

  // ===== Detail =====
  function openDetail(id) {
    const c = loadContracts().find((item) => item.id === id);
    if (!c) return;
    const sellerAddr = buildAddress("seller", c);
    const buyerAddr = buildAddress("buyer", c);
    const loc = buildLocation(c);

    modalContent.innerHTML = `
      <h2 class="view-title">不動産売買契約書</h2>
      <p class="view-date">契約日：${formatDate(c.contractDate)}</p>
      <div class="view-section">
        <h3 class="view-section-title">第1条　契約当事者</h3>
        <div class="view-row"><span class="view-label">売主（甲）</span><span class="view-value">${esc(c.sellerName)}</span></div>
        <div class="view-row"><span class="view-label">売主住所</span><span class="view-value">${c.sellerZip ? "〒" + esc(c.sellerZip) + " " : ""}${esc(sellerAddr)}</span></div>
        <div class="view-row"><span class="view-label">売主電話</span><span class="view-value">${esc(c.sellerPhone || "—")}</span></div>
        <div class="view-row"><span class="view-label">買主（乙）</span><span class="view-value">${esc(c.buyerName)}</span></div>
        <div class="view-row"><span class="view-label">買主住所</span><span class="view-value">${c.buyerZip ? "〒" + esc(c.buyerZip) + " " : ""}${esc(buyerAddr)}</span></div>
        <div class="view-row"><span class="view-label">買主電話</span><span class="view-value">${esc(c.buyerPhone || "—")}</span></div>
      </div>
      <div class="view-section">
        <h3 class="view-section-title">第2条　物件の詳細</h3>
        <div class="view-row"><span class="view-label">所在地</span><span class="view-value">${esc(loc)}</span></div>
        <div class="view-row"><span class="view-label">土地面積</span><span class="view-value">${c.landArea ? esc(c.landArea) + " ㎡" : "—"}</span></div>
        <div class="view-row"><span class="view-label">建物面積</span><span class="view-value">${c.buildingArea ? esc(c.buildingArea) + " ㎡" : "—"}</span></div>
        <div class="view-row"><span class="view-label">構造</span><span class="view-value">${esc(c.structure || "—")}</span></div>
        <div class="view-row"><span class="view-label">階数</span><span class="view-value">${c.floors ? esc(c.floors) + " 階建て" : "—"}</span></div>
        <div class="view-row"><span class="view-label">築年数</span><span class="view-value">${c.buildingAge ? esc(c.buildingAge) + " 年" : "—"}</span></div>
        <div class="view-row"><span class="view-label">間取り</span><span class="view-value">${esc(c.layout || "—")}</span></div>
      </div>
      <div class="view-section">
        <h3 class="view-section-title">第3条　売買代金および支払い条件</h3>
        <div class="view-row"><span class="view-label">売買代金</span><span class="view-value">${c.salePrice ? "金 " + formatPrice(c.salePrice) + " 円" : "—"}</span></div>
        <div class="view-row"><span class="view-label">手付金</span><span class="view-value">${c.deposit ? "金 " + formatPrice(c.deposit) + " 円" : "—"}</span></div>
        <div class="view-row"><span class="view-label">残代金</span><span class="view-value">${c.remainingPrice ? "金 " + formatPrice(c.remainingPrice) + " 円" : "—"}</span></div>
        <div class="view-row"><span class="view-label">手付金期日</span><span class="view-value">${formatDate(c.depositDeadline)}</span></div>
        <div class="view-row"><span class="view-label">残代金期日</span><span class="view-value">${formatDate(c.remainingDeadline)}</span></div>
        <div class="view-row"><span class="view-label">支払い条件</span><span class="view-value">${esc(c.paymentTerms || "—")}</span></div>
      </div>
      <div class="view-section">
        <h3 class="view-section-title">第4条　引渡し</h3>
        <div class="view-row"><span class="view-label">引渡し日</span><span class="view-value">${formatDate(c.deliveryDate)}</span></div>
        <div class="view-row"><span class="view-label">引渡し方法</span><span class="view-value">${esc(c.deliveryMethod || "—")}</span></div>
        <div class="view-row"><span class="view-label">備考</span><span class="view-value">${esc(c.deliveryNotes || "—")}</span></div>
      </div>
      <div class="view-section">
        <h3 class="view-section-title">第5条　所有権移転</h3>
        <div class="view-row"><span class="view-label">移転日</span><span class="view-value">${formatDate(c.transferDate)}</span></div>
        <div class="view-row"><span class="view-label">登記費用</span><span class="view-value">${esc(c.registrationCost || "—")}</span></div>
        <div class="view-row"><span class="view-label">司法書士</span><span class="view-value">${esc(c.judicialScrivener || "—")}</span></div>
        <div class="view-row"><span class="view-label">特記事項</span><span class="view-value">${esc(c.transferNotes || "—")}</span></div>
      </div>`;
    modalOverlay.classList.add("active");
  }

  // ===== Edit =====
  function editField(label, name, value, type = "text", opts = {}) {
    const id = `edit_${name}`;
    if (type === "select") {
      const options = opts.options || [];
      const optHtml = `<option value="">選択してください</option>` +
        options.map((o) => `<option value="${esc(o)}"${value === o ? " selected" : ""}>${esc(o)}</option>`).join("");
      return `<div class="edit-group"><label for="${id}">${esc(label)}</label><select id="${id}" data-field="${name}">${optHtml}</select></div>`;
    }
    if (type === "textarea") {
      return `<div class="edit-group"><label for="${id}">${esc(label)}</label><textarea id="${id}" data-field="${name}" rows="2">${esc(value)}</textarea></div>`;
    }
    if (opts.unit) {
      const prefixHtml = opts.unitPrefix ? `<span class="eu-label eu-prefix">${esc(opts.unitPrefix)}</span>` : "";
      const suffixHtml = opts.unitSuffix ? `<span class="eu-label eu-suffix">${esc(opts.unitSuffix)}</span>` : "";
      const numericClass = type === "number" ? " edit-input-numeric" : "";
      const stepAttr = opts.step ? ` step="${opts.step}"` : "";
      return `<div class="edit-group"><label for="${id}">${esc(label)}</label>
        <div class="edit-unit-wrap">${prefixHtml}<input id="${id}" data-field="${name}" type="${type}" value="${esc(value)}"${stepAttr} min="0" class="${numericClass}">${suffixHtml}</div></div>`;
    }
    return `<div class="edit-group"><label for="${id}">${esc(label)}</label><input id="${id}" data-field="${name}" type="${type}" value="${esc(value)}"></div>`;
  }

  function openEdit(id) {
    const c = loadContracts().find((item) => item.id === id);
    if (!c) return;
    editingId = id;

    editModalBody.innerHTML = `
      <div class="edit-section">
        <div class="edit-section-title">基本情報</div>
        <div class="edit-row">${editField("契約日", "contractDate", c.contractDate || "", "date")}</div>
      </div>
      <div class="edit-section">
        <div class="edit-section-title">売主（甲）</div>
        <div class="edit-row">${editField("氏名", "sellerName", c.sellerName || "")}</div>
        <div class="edit-row">
          ${editField("郵便番号", "sellerZip", c.sellerZip || "", "text", { unit: true, unitPrefix: "〒" })}
          ${editField("電話番号", "sellerPhone", c.sellerPhone || "", "tel")}
        </div>
        <div class="edit-row">
          ${editField("都道府県", "sellerPrefecture", c.sellerPrefecture || "")}
          ${editField("市区町村", "sellerCity", c.sellerCity || "")}
        </div>
        <div class="edit-row">${editField("番地・建物名", "sellerStreet", c.sellerStreet || "")}</div>
      </div>
      <div class="edit-section">
        <div class="edit-section-title">買主（乙）</div>
        <div class="edit-row">${editField("氏名", "buyerName", c.buyerName || "")}</div>
        <div class="edit-row">
          ${editField("郵便番号", "buyerZip", c.buyerZip || "", "text", { unit: true, unitPrefix: "〒" })}
          ${editField("電話番号", "buyerPhone", c.buyerPhone || "", "tel")}
        </div>
        <div class="edit-row">
          ${editField("都道府県", "buyerPrefecture", c.buyerPrefecture || "")}
          ${editField("市区町村", "buyerCity", c.buyerCity || "")}
        </div>
        <div class="edit-row">${editField("番地・建物名", "buyerStreet", c.buyerStreet || "")}</div>
      </div>
      <div class="edit-section">
        <div class="edit-section-title">物件の詳細</div>
        <div class="edit-row">
          ${editField("都道府県", "propertyPrefecture", c.propertyPrefecture || "")}
          ${editField("市区町村", "propertyCity", c.propertyCity || "")}
        </div>
        <div class="edit-row">${editField("番地", "propertyStreet", c.propertyStreet || "")}</div>
        <div class="edit-row">
          ${editField("土地面積", "landArea", c.landArea || "", "number", { unit: true, unitSuffix: "㎡", step: "0.01" })}
          ${editField("建物面積", "buildingArea", c.buildingArea || "", "number", { unit: true, unitSuffix: "㎡", step: "0.01" })}
        </div>
        <div class="edit-row">
          ${editField("築年数", "buildingAge", c.buildingAge || "", "number", { unit: true, unitSuffix: "年", step: "1" })}
          ${editField("間取り", "layout", c.layout || "")}
        </div>
        <div class="edit-row">
          ${editField("構造", "structure", c.structure || "", "select", { options: ["木造", "鉄骨造", "鉄筋コンクリート造", "鉄骨鉄筋コンクリート造", "軽量鉄骨造", "その他"] })}
          ${editField("階数", "floors", c.floors || "", "number", { unit: true, unitSuffix: "階建て", step: "1" })}
        </div>
      </div>
      <div class="edit-section">
        <div class="edit-section-title">売買代金・支払い条件</div>
        <div class="edit-row">
          ${editField("売買代金", "salePrice", c.salePrice || "", "number", { unit: true, unitPrefix: "金", unitSuffix: "円", step: "1" })}
        </div>
        <div class="edit-row">
          ${editField("手付金", "deposit", c.deposit || "", "number", { unit: true, unitPrefix: "金", unitSuffix: "円", step: "1" })}
          ${editField("残代金", "remainingPrice", c.remainingPrice || "", "number", { unit: true, unitPrefix: "金", unitSuffix: "円", step: "1" })}
        </div>
        <div class="edit-row">
          ${editField("手付金期日", "depositDeadline", c.depositDeadline || "", "date")}
          ${editField("残代金期日", "remainingDeadline", c.remainingDeadline || "", "date")}
        </div>
        <div class="edit-row">${editField("支払い条件", "paymentTerms", c.paymentTerms || "", "textarea")}</div>
      </div>
      <div class="edit-section">
        <div class="edit-section-title">引渡し</div>
        <div class="edit-row">
          ${editField("引渡し日", "deliveryDate", c.deliveryDate || "", "date")}
          ${editField("引渡し方法", "deliveryMethod", c.deliveryMethod || "", "select", { options: ["現状有姿", "更地渡し", "リフォーム後", "その他"] })}
        </div>
        <div class="edit-row">${editField("備考", "deliveryNotes", c.deliveryNotes || "", "textarea")}</div>
      </div>
      <div class="edit-section">
        <div class="edit-section-title">所有権移転</div>
        <div class="edit-row">
          ${editField("移転日", "transferDate", c.transferDate || "", "date")}
          ${editField("登記費用負担", "registrationCost", c.registrationCost || "", "select", { options: ["買主負担", "売主負担", "折半"] })}
        </div>
        <div class="edit-row">${editField("司法書士", "judicialScrivener", c.judicialScrivener || "")}</div>
        <div class="edit-row">${editField("特記事項", "transferNotes", c.transferNotes || "", "textarea")}</div>
      </div>`;
    editModalOverlay.classList.add("active");
  }

  btnEditSave.addEventListener("click", () => {
    if (!editingId) return;
    const contracts = loadContracts();
    const idx = contracts.findIndex((c) => c.id === editingId);
    if (idx === -1) return;

    const updated = { ...contracts[idx] };
    editModalBody.querySelectorAll("[data-field]").forEach((el) => {
      updated[el.dataset.field] = el.value.trim();
    });

    const error = validateForm(updated);
    if (error) {
      showToast(error, true);
      return;
    }

    updated.updatedAt = new Date().toISOString();
    contracts[idx] = updated;
    saveContracts(contracts);
    closeEditModal();
    renderList();
    showToast("契約書を更新しました");
  });

  function closeEditModal() {
    editModalOverlay.classList.remove("active");
    editingId = null;
  }

  btnEditCancel.addEventListener("click", closeEditModal);
  editModalClose.addEventListener("click", closeEditModal);
  editModalOverlay.addEventListener("click", (e) => {
    if (e.target === editModalOverlay) closeEditModal();
  });

  // ===== Delete =====
  function deleteContract(id) {
    if (!confirm("この契約書を削除しますか？")) return;
    let contracts = loadContracts();
    contracts = contracts.filter((c) => c.id !== id);
    saveContracts(contracts);
    renderList();
    showToast("契約書を削除しました");
  }

  // ===== Detail Modal =====
  modalClose.addEventListener("click", () => modalOverlay.classList.remove("active"));
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.remove("active");
  });

  // ===== Utilities =====
  function esc(str) {
    if (!str) return "";
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function showToast(message, isError = false) {
    const existing = document.querySelector(".toast");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    toast.className = "toast";
    if (isError) toast.style.background = "#c0392b";
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }

  // ===== Init =====
  renderList();
});
