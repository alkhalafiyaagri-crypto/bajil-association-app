(() => {
  "use strict";
  const GREEN = "#168447";
  const PACKS = ["كرتون", "سلة", "بابور/سائب"];
  const BASKET_CROPS = new Set(["مانجو", "بامية", "طماطم", "بطاطس", "بطاط"]);
  const LOGO = "data:image/jpeg;base64,__B64__";

  window.normalizeMangoPackaging = function(records) {
    if (!Array.isArray(records)) return [];
    return records.map(record => {
      if (!record || !Array.isArray(record.items)) return record;
      return {...record, items: record.items.map(item =>
        item && BASKET_CROPS.has(item.crop) ? {...item, packaging:"سلة"} : item
      )};
    });
  };

  const style = document.createElement("style");
  style.id = "bajil-watermark-mango-branding";
  style.textContent = `
    body {
      background-color:#e3f4e8 !important;
      background-image:
        linear-gradient(rgba(227,244,232,.82),rgba(227,244,232,.82)),
        url("${LOGO}");
      background-position:center center, center 56%;
      background-size:cover, 360px 360px;
      background-repeat:no-repeat,no-repeat;
      background-attachment:fixed,fixed;
    }
    .corner-emblem { display:none !important; }
    .banner-top-row { grid-template-columns:minmax(0,1fr) !important; }
    .main-container .card,
    .cargo-box,.templates-bar,.fruits-panel,.period-controls-box,
    .period-summary-banner,.mix-panel,.filters-grid {
      background-color:rgba(248,255,250,.93) !important;
    }
    .card,.cargo-box,.templates-bar,.fruits-panel,.period-controls-box,
    .period-summary-banner,.upload-report-box,.mix-panel,.filters-grid,
    .focus-card,.kpi-card,.cum-card,.table-wrap,.cargo-row,
    .uploaded-report-item,.modal-card,.voucher-grid {
      border:2px solid ${GREEN} !important;
      border-radius:18px !important;
    }
    .field input,.field select,.field textarea,.fruit-search {
      border:2px solid ${GREEN} !important;
      border-radius:13px !important;
    }
    .field label { text-align:center !important; display:block; }
    .templates-title,.fruits-panel-head span { text-align:center !important; }
    .template-btn,.fruit-chip,.period-tab-btn,.status-pill {
      border:1.8px solid ${GREEN} !important;
      border-radius:999px !important;
    }
    @media print {
      @page { size:A4 portrait; margin:8mm; }
      html,body { min-width:0 !important; width:100% !important; overflow:visible !important; }
      body {
        background-color:#fff !important;
        background-image:linear-gradient(rgba(255,255,255,.90),rgba(255,255,255,.90)),url("${LOGO}") !important;
        background-position:center center,center center !important;
        background-size:cover,260px 260px !important;
        background-repeat:no-repeat,no-repeat !important;
        background-attachment:fixed,fixed !important;
        color:#111 !important; padding:0 !important; font-size:10.5pt !important;
      }
      * { -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; }
      .no-print,.toast { display:none !important; }
      .main-container { width:100% !important; max-width:100% !important; margin:0 !important; padding:0 !important; gap:5mm !important; }
      .card,.cargo-box,.templates-bar,.fruits-panel,.period-controls-box,
      .period-summary-banner,.mix-panel,.focus-card,.kpi-card,.cum-card,
      .filters-grid,.table-wrap,.cargo-row,.voucher-grid {
        border:1.6px solid #168447 !important; border-radius:5mm !important;
        box-shadow:none !important; break-inside:avoid !important;
        background:rgba(255,255,255,.88) !important;
      }
      .section-head { border-bottom:1.5px solid #168447 !important; }
      .section-head h2,.cargo-box-top h3,.mix-panel-head h3,
      .cum-section h3,.focus-head h3 { color:#075c31 !important; }
      .field label { color:#111 !important; text-align:center !important; }
      .field input,.field select,.field textarea {
        border:1.4px solid #168447 !important; color:#111 !important; background:#fff !important;
      }
      .table-wrap { overflow:visible !important; }
      table { width:100% !important; border-collapse:collapse !important; font-size:9pt !important; }
      th { background:#075c31 !important; color:#fff !important; border:1px solid #075c31 !important; }
      td { color:#111 !important; border:1px solid #8bb99a !important; }
      tr:nth-child(even) td { background:#f1f8f3 !important; }
      .item-chip,.pack-pill,.metric-badge,.mix-chip { border:1px solid #168447 !important; }
      body.printing-voucher .modal-card { border:2px solid #168447 !important; border-radius:5mm !important; }
    }
  `;
  document.head.appendChild(style);

  function setPackagingForRow(row) {
    if (!row) return;
    const crop = row.querySelector(".cargo-crop");
    const pack = row.querySelector(".cargo-pack");
    if (!crop || !pack) return;
    const current = pack.value;
    const basketOnly = BASKET_CROPS.has(crop.value);
    const options = basketOnly ? ["سلة"] : PACKS;
    const present = Array.from(pack.options).map(option => option.value);
    if (present.length !== options.length || present.some((value,index) => value !== options[index])) {
      pack.replaceChildren(...options.map(value => {
        const option = document.createElement("option");
        option.value = value; option.textContent = value; return option;
      }));
    }
    pack.value = basketOnly ? "سلة" : (PACKS.includes(current) ? current : "كرتون");
    pack.disabled = basketOnly;
    pack.setAttribute("aria-label",basketOnly ? "التعبئة سلة" : "نوع التعبئة");
  }

  function enforceAllRows(root=document) {
    root.querySelectorAll("#cargoRowsContainer .cargo-row").forEach(setPackagingForRow);
  }

  document.addEventListener("change",event => {
    if (event.target.matches(".cargo-crop")) setPackagingForRow(event.target.closest(".cargo-row"));
  },true);

  const form=document.getElementById("approvalForm");
  if(form) form.addEventListener("submit",()=>enforceAllRows(),true);
  const rowsContainer=document.getElementById("cargoRowsContainer");
  if(rowsContainer) new MutationObserver(()=>enforceAllRows(rowsContainer)).observe(rowsContainer,{childList:true,subtree:true});

  try {
    if(typeof approvals!=="undefined" && Array.isArray(approvals)) {
      const normalized=window.normalizeMangoPackaging(approvals);
      const changed=JSON.stringify(normalized)!==JSON.stringify(approvals);
      if(changed && typeof saveApprovals==="function") {
        approvals=normalized;
        saveApprovals("تم توحيد تعبئة المحاصيل المحددة إلى سلة");
      }
    }
  } catch(error) { console.warn("Mango data normalization skipped:",error); }

  if (typeof window.saveApprovals === "function" && !window.saveApprovals.__basketRuleWrapped) {
    const originalSaveApprovals = window.saveApprovals;
    const wrappedSaveApprovals = function(...args) {
      if (typeof approvals !== "undefined" && Array.isArray(approvals)) {
        approvals = window.normalizeMangoPackaging(approvals);
      }
      return originalSaveApprovals.apply(this, args);
    };
    wrappedSaveApprovals.__basketRuleWrapped = true;
    window.saveApprovals = wrappedSaveApprovals;
  }

  enforceAllRows();
})();