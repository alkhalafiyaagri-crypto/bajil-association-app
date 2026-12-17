(() => {
  "use strict";
  const GREEN = "#168447";
  const PACKS = ["كرتون", "سلة", "بابور"];
  const BASKET_CROPS = new Set(["مانجو", "باميا", "بامية", "الباميا", "طماطم", "بطاطس", "بطاط"]);
  const LOGO = "data:image/webp;base64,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";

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
      @page { size:A4 landscape; margin:6mm; }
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
      body.printing-voucher .modal-backdrop {
        display:block !important; position:static !important; inset:auto !important;
        padding:0 !important; background:transparent !important;
      }
      body.printing-voucher .modal-card,
      body.printing-voucher .voucher-grid {
        width:100% !important; max-width:100% !important; max-height:none !important;
        overflow:visible !important; padding:0 !important; margin:0 !important;
        border:0 !important; border-radius:0 !important; box-shadow:none !important;
        background:transparent !important;
      }
      body.printing-voucher .voucher-top { border-bottom:1px solid #168447 !important; }
    }
  /* Mobile layout regression fix: keep quick-crop grid in normal document flow.
     The previous 92px cap let overflowing grid items paint over the cargo form. */
  @media screen and (max-width: 600px) {
    #entrySection .cargo-box {
      display:flex !important;
      flex-direction:column !important;
      align-items:stretch !important;
      height:auto !important;
      min-height:0 !important;
      overflow:visible !important;
      position:relative !important;
    }
    #entrySection .fruits-panel {
      display:block !important;
      position:relative !important;
      flex:0 0 auto !important;
      width:100% !important;
      height:auto !important;
      min-height:0 !important;
      max-height:none !important;
      overflow:visible !important;
      margin-bottom:10px !important;
    }
    #entrySection .fruits-chips {
      display:grid !important;
      grid-template-columns:repeat(4,minmax(0,1fr)) !important;
      grid-auto-rows:minmax(34px,auto) !important;
      align-content:start !important;
      height:auto !important;
      min-height:0 !important;
      max-height:none !important;
      overflow:visible !important;
      position:relative !important;
      gap:5px !important;
    }
    #entrySection .fruit-chip {
      display:block !important;
      width:100% !important;
      min-width:0 !important;
      min-height:42px !important;
      height:auto !important;
      padding:6px 4px !important;
      white-space:normal !important;
      overflow:visible !important;
      overflow-wrap:anywhere !important;
      text-overflow:clip !important;
      line-height:1.35 !important;
    }
    #entrySection #cargoRowsContainer {
      display:flex !important;
      flex:0 0 auto !important;
      flex-direction:column !important;
      position:relative !important;
      inset:auto !important;
      width:100% !important;
      height:auto !important;
      min-height:0 !important;
      max-height:none !important;
      overflow:visible !important;
      margin-top:2px !important;
      clear:both !important;
    }
    #entrySection #cargoRowsContainer .cargo-row {
      position:relative !important;
      inset:auto !important;
      transform:none !important;
      float:none !important;
      width:100% !important;
      height:auto !important;
      min-height:0 !important;
      flex:0 0 auto !important;
      align-self:stretch !important;
    }
    #entrySection #liveMixPreview,
    #entrySection .form-actions {
      position:relative !important;
      inset:auto !important;
      float:none !important;
      clear:both !important;
      flex:0 0 auto !important;
      width:100% !important;
      height:auto !important;
      min-height:0 !important;
      overflow:visible !important;
      margin-top:10px !important;
      z-index:1 !important;
    }
    #entrySection .form-actions > div {
      display:flex !important;
      flex-wrap:wrap !important;
      justify-content:center !important;
      width:100% !important;
      gap:8px !important;
    }
    #entrySection .form-actions .btn {
      min-height:40px !important;
      white-space:normal !important;
    }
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
    const normalizedCurrent = current === "بابور" || current.startsWith("بابور/") ? "بابور" : current;
    pack.value = basketOnly ? "سلة" : (PACKS.includes(normalizedCurrent) ? normalizedCurrent : "كرتون");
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