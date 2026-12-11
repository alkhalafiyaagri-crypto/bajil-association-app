(() => {
  "use strict";
  const GREEN = "#168447";
  const PACKS = ["كرتون", "بسلة", "بابور/سائب"];

  const style = document.createElement("style");
  style.id = "bajil-green-round-print-polish";
  style.textContent = `
    /* Consistent rounded green framing for every form, field and template */
    .card, .cargo-box, .templates-bar, .fruits-panel, .period-controls-box,
    .period-summary-banner, .upload-report-box, .mix-panel, .filters-grid,
    .focus-card, .kpi-card, .cum-card, .table-wrap, .cargo-row,
    .uploaded-report-item, .modal-card, .voucher-grid {
      border: 2px solid ${GREEN} !important;
      border-radius: 18px !important;
    }
    .field input, .field select, .field textarea, .fruit-search {
      border: 2px solid ${GREEN} !important;
      border-radius: 13px !important;
      outline-offset: 2px;
    }
    .field label { text-align: center !important; display:block; }
    .templates-title, .fruits-panel-head span { text-align:center; }
    .template-btn, .fruit-chip, .period-tab-btn, .status-pill {
      border: 1.8px solid ${GREEN} !important;
      border-radius: 999px !important;
    }
    @media print {
      @page { size: A4 portrait; margin: 8mm; }
      html, body { min-width:0 !important; width:100% !important; overflow:visible !important; }
      body { background:#fff !important; color:#111 !important; padding:0 !important; font-size:10.5pt !important; }
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      .no-print, .toast { display:none !important; }
      .main-container { width:100% !important; max-width:100% !important; margin:0 !important; padding:0 !important; gap:5mm !important; }
      .card, .cargo-box, .templates-bar, .fruits-panel, .period-controls-box,
      .period-summary-banner, .mix-panel, .focus-card, .kpi-card, .cum-card,
      .filters-grid, .table-wrap, .cargo-row, .voucher-grid {
        border:1.6px solid #168447 !important;
        border-radius:5mm !important;
        box-shadow:none !important;
        break-inside:avoid !important;
        background:#fff !important;
      }
      .section-head { border-bottom:1.5px solid #168447 !important; }
      .section-head h2, .cargo-box-top h3, .mix-panel-head h3,
      .cum-section h3, .focus-head h3 { color:#075c31 !important; }
      .field label { color:#111 !important; text-align:center !important; }
      .field input, .field select, .field textarea {
        border:1.4px solid #168447 !important;
        color:#111 !important; background:#fff !important;
      }
      .table-wrap { overflow:visible !important; }
      table { width:100% !important; border-collapse:collapse !important; font-size:9pt !important; }
      th { background:#075c31 !important; color:#fff !important; border:1px solid #075c31 !important; }
      td { color:#111 !important; border:1px solid #8bb99a !important; }
      tr:nth-child(even) td { background:#f1f8f3 !important; }
      .item-chip, .pack-pill, .metric-badge, .mix-chip { border:1px solid #168447 !important; }
      body.printing-voucher .modal-card { border:2px solid #168447 !important; border-radius:5mm !important; }
    }
  `;
  document.head.appendChild(style);

  function setPackagingForRow(row) {
    const crop = row.querySelector(".cargo-crop");
    const pack = row.querySelector(".cargo-pack");
    if (!crop || !pack) return;
    const current = pack.value;
    const isMango = crop.value === "مانجو";
    const options = isMango ? ["بسلة"] : PACKS;
    const present = Array.from(pack.options).map(option => option.value);
    if (present.length !== options.length || present.some((value, index) => value !== options[index])) {
      pack.replaceChildren(...options.map(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        return option;
      }));
    }
    pack.value = isMango ? "بسلة" : (PACKS.includes(current) ? current : "كرتون");
    pack.disabled = isMango;
    pack.setAttribute("aria-label", isMango ? "تعبئة المانجو بسلة فقط" : "نوع التعبئة");
  }

  function enforceAllRows(root = document) {
    root.querySelectorAll("#cargoRowsContainer .cargo-row").forEach(setPackagingForRow);
  }

  document.addEventListener("change", event => {
    if (event.target.matches(".cargo-crop")) {
      setPackagingForRow(event.target.closest(".cargo-row"));
    }
  }, true);

  const form = document.getElementById("approvalForm");
  if (form) {
    form.addEventListener("submit", () => enforceAllRows(), true);
  }

  const rowsContainer = document.getElementById("cargoRowsContainer");
  if (rowsContainer) {
    new MutationObserver(() => enforceAllRows(rowsContainer)).observe(rowsContainer, { childList:true, subtree:true });
  }

  function removeInvalidMangoStatLabels(root = document) {
    root.querySelectorAll(".metric-row").forEach(row => {
      const label = row.querySelector("span:first-child");
      if (label && /موافقات مانجو\\s*\\((?:كرتون|بابور)\\)/.test(label.textContent)) row.remove();
    });
  }
  const dashboard = document.getElementById("dashboardSection");
  if (dashboard) {
    new MutationObserver(() => removeInvalidMangoStatLabels(dashboard)).observe(dashboard, { childList:true, subtree:true });
  }

  // Existing stored mango records are normalized to the only supported package.
  try {
    if (typeof approvals !== "undefined" && Array.isArray(approvals)) {
      let changed = false;
      approvals.forEach(record => (record.items || []).forEach(item => {
        if (item && item.crop === "مانجو" && item.packaging !== "بسلة") {
          item.packaging = "بسلة";
          changed = true;
        }
      }));
      if (changed && typeof saveApprovals === "function") {
        saveApprovals("تم توحيد تعبئة المانجو إلى بسلة فقط");
      }
    }
  } catch (error) {
    console.warn("Mango packaging normalization skipped:", error);
  }

  enforceAllRows();
  removeInvalidMangoStatLabels();
})();