/* UMHOME Showroom Smart Filter Add-on v8
   กรองต่อเนื่อง: ยี่ห้อ -> รุ่นรถ -> สี
   วางไฟล์นี้ไว้ข้าง index.html และเพิ่มก่อน </body>:
   <script src="showroom-color-addon.js?v=8"></script>
*/
(function () {
  'use strict';

  const COLOR_ORDER = [
    'ขาว', 'ดำ', 'เทา', 'เงิน', 'แดง', 'น้ำเงิน', 'ฟ้า', 'เขียว',
    'น้ำตาล', 'ทอง', 'ส้ม', 'เหลือง', 'ม่วง', 'ชมพู', 'ทูโทน', 'อื่น ๆ'
  ];

  const COLOR_DOTS = {
    'ขาว':'#fff', 'ดำ':'#242424', 'เทา':'#8b9098', 'เงิน':'#c4c9cf',
    'แดง':'#d94a4a', 'น้ำเงิน':'#355faa', 'ฟ้า':'#58aee8', 'เขียว':'#4c956c',
    'น้ำตาล':'#8b5e3c', 'ทอง':'#c79a3b', 'ส้ม':'#ed7d31', 'เหลือง':'#e4c536',
    'ม่วง':'#7c58a1', 'ชมพู':'#d987a4', 'ทูโทน':'linear-gradient(135deg,#fff 0 50%,#333 50%)',
    'อื่น ๆ':'#b8b2aa'
  };

  let selectedBrand = 'all';
  let selectedModel = 'all';
  let selectedColor = 'all';
  let installed = false;

  function clean(value) {
    return String(value || '').trim().replace(/\s+/g, ' ');
  }

  function keyOf(value) {
    return clean(value).toLocaleLowerCase('th-TH');
  }

  function inferColorGroup(value) {
    const compact = clean(value).replace(/\s+/g, '').toLowerCase();
    if (!compact) return '';
    if (/ทูโทน|สองสี|2tone|two[- ]?tone/.test(compact)) return 'ทูโทน';
    if (/บรอนซ์ทอง|แชมเปญ|champagne|gold|สีทอง|ทอง/.test(compact)) return 'ทอง';
    if (/บรอนซ์เงิน|บรอนซ์|ซิลเวอร์|silver|สีเงิน|เงิน/.test(compact)) return 'เงิน';
    if (/ฟ้า|skyblue|lightblue/.test(compact)) return 'ฟ้า';
    if (/กรมท่า|navy|น้ำเงิน|blue/.test(compact)) return 'น้ำเงิน';
    if (/ขาว|white|มุก|ครีม/.test(compact)) return 'ขาว';
    if (/เทา|gray|grey|ไทเทเนียม|gunmetal|กันเมทัล/.test(compact)) return 'เทา';
    if (/ดำ|black/.test(compact)) return 'ดำ';
    if (/แดง|red/.test(compact)) return 'แดง';
    if (/เขียว|green/.test(compact)) return 'เขียว';
    if (/น้ำตาล|brown/.test(compact)) return 'น้ำตาล';
    if (/ส้ม|orange/.test(compact)) return 'ส้ม';
    if (/เหลือง|yellow/.test(compact)) return 'เหลือง';
    if (/ม่วง|purple/.test(compact)) return 'ม่วง';
    if (/ชมพู|pink/.test(compact)) return 'ชมพู';
    return 'อื่น ๆ';
  }

  function brandName(car) {
    return clean(car && car.brand);
  }

  function modelName(car) {
    let value = clean(car && car.model);
    const brand = brandName(car);
    if (value && brand && keyOf(value).startsWith(keyOf(brand) + ' ')) {
      value = clean(value.slice(brand.length));
    }
    return value;
  }

  function colorGroup(car) {
    return clean(car && car.color_group) || inferColorGroup(car && car.color_name);
  }

  function colorName(car) {
    return clean(car && (car.color_name || car.color_group));
  }

  function searchBlob(car) {
    return [
      car && car.brand, car && car.model, car && car.sub_model, car && car.year,
      car && car.price, car && car.engine, car && car.gear,
      car && car.color_group, car && car.color_name,
      car && car.license_plate
    ].filter(Boolean).join(' ').toLowerCase();
  }

  function escapeText(value) {
    return String(value || '').replace(/[&<>"']/g, (ch) => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[ch]));
  }

  function groupedOptions(cars, getter) {
    const map = new Map();
    (Array.isArray(cars) ? cars : []).forEach((car) => {
      const label = clean(getter(car));
      const key = keyOf(label);
      if (!key) return;
      const current = map.get(key);
      if (current) current.count += 1;
      else map.set(key, { key, label, count: 1 });
    });
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, 'th', { numeric: true }));
  }

  function filterByBrand(cars) {
    if (selectedBrand === 'all') return cars;
    return cars.filter((car) => keyOf(brandName(car)) === selectedBrand);
  }

  function filterByModel(cars) {
    if (selectedModel === 'all') return cars;
    return cars.filter((car) => keyOf(modelName(car)) === selectedModel);
  }

  function injectStyles() {
    if (document.getElementById('um-smart-filter-style')) return;
    const style = document.createElement('style');
    style.id = 'um-smart-filter-style';
    style.textContent = `
      .showroom-color-tag{display:inline-flex!important;align-items:center;gap:5px}
      .showroom-color-dot{display:inline-block;width:11px;height:11px;border-radius:50%;border:1px solid rgba(30,25,20,.2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.35);flex:none}
      .showroom-color-spec .showroom-color-dot{width:13px;height:13px;margin-right:5px;vertical-align:-1px}
      .um-smart-filter{margin:10px 0 12px;padding:11px;border:1px solid rgba(123,139,160,.18);border-radius:15px;background:rgba(255,255,255,.78);box-shadow:0 3px 12px rgba(30,50,80,.05)}
      .um-smart-filter-head{display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;user-select:none}
      .um-smart-filter-summary{min-width:0;display:flex;flex-direction:column;gap:2px}
      .um-smart-filter-title{font-size:12px;font-weight:900;color:#253047}
      .um-smart-filter-desc{font-size:11px;font-weight:700;color:#718096;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .um-smart-filter-toggle{flex:none;width:34px;height:34px;border:1px solid rgba(123,139,160,.2);border-radius:999px;background:#fff;color:#253047;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px rgba(30,50,80,.05)}
      .um-smart-filter-toggle svg{width:16px;height:16px;transition:transform .22s ease}
      .um-smart-filter:not(.is-collapsed) .um-smart-filter-toggle svg{transform:rotate(180deg)}
      .um-smart-filter-body{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:10px;overflow:hidden;transition:max-height .26s ease,opacity .2s ease,margin-top .2s ease;max-height:520px;opacity:1}
      .um-smart-filter.is-collapsed .um-smart-filter-body{max-height:0;opacity:0;margin-top:0;pointer-events:none}
      .um-smart-filter-field{display:flex;flex-direction:column;gap:5px;min-width:0}
      .um-smart-filter-field>span{padding-left:2px;color:#718096;font-size:11px;font-weight:800}
      .um-smart-filter-select{width:100%;min-width:0;height:42px;padding:0 34px 0 11px;border:1px solid rgba(123,139,160,.22);border-radius:12px;background:#fff;color:#253047;font:700 12.5px inherit;outline:none}
      .um-smart-filter-select:focus{border-color:#38bdf8;box-shadow:0 0 0 3px rgba(56,189,248,.12)}
      .um-smart-filter-select:disabled{opacity:.55}
      .um-smart-filter-reset{grid-column:1/-1;display:none;justify-self:end;border:0;background:none;padding:0 2px;color:#1683d8;font:800 11.5px inherit;cursor:pointer}
      .um-smart-filter.has-selection .um-smart-filter-reset{display:block}
      @media(max-width:680px){.um-smart-filter-body{grid-template-columns:1fr 1fr}.um-smart-filter-field:last-of-type{grid-column:1/-1}.um-smart-filter-select{height:41px}}
      @media(max-width:420px){.um-smart-filter-body{grid-template-columns:1fr}.um-smart-filter-field:last-of-type{grid-column:auto}}

      /* v8: ซ่อนชุดค้นหาและตัวกรองทั้งหมดไว้ในแถบเดียว */
      .um-all-filter-shell{margin:8px 0 10px}
      .um-all-filter-toggle{width:100%;min-height:46px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px 8px 13px;border:1px solid rgba(123,139,160,.18);border-radius:15px;background:rgba(255,255,255,.94);box-shadow:0 3px 12px rgba(30,50,80,.06);color:#253047;cursor:pointer;text-align:left}
      .um-all-filter-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
      .um-all-filter-title{font-size:12.5px;font-weight:900}
      .um-all-filter-desc{font-size:10.8px;font-weight:700;color:#718096;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .um-all-filter-arrow{flex:none;width:32px;height:32px;border:1px solid rgba(123,139,160,.18);border-radius:999px;background:#fff;display:inline-flex;align-items:center;justify-content:center}
      .um-all-filter-arrow svg{width:16px;height:16px;transition:transform .24s ease}
      .um-all-filter-shell:not(.is-collapsed) .um-all-filter-arrow svg{transform:rotate(180deg)}
      .um-all-filter-body{overflow:hidden;max-height:1800px;opacity:1;transform:translateY(0);transition:max-height .32s cubic-bezier(.22,1,.36,1),opacity .2s ease,transform .26s ease,margin-top .24s ease;margin-top:8px}
      .um-all-filter-shell.is-collapsed .um-all-filter-body{max-height:0!important;opacity:0;transform:translateY(-8px);margin-top:0;pointer-events:none}
      .um-all-filter-shell .um-smart-filter-head{display:none!important}
      .um-all-filter-shell .um-smart-filter-body{max-height:none!important;opacity:1!important;transform:none!important;margin-top:0!important;pointer-events:auto!important}
      .um-all-filter-shell .um-smart-filter{margin-top:8px}
      @media(min-width:769px){.um-all-filter-toggle{display:none}.um-all-filter-body{max-height:none!important;opacity:1!important;transform:none!important;margin-top:0!important;overflow:visible!important}}
    `;
    document.head.appendChild(style);
  }

  function ensureFilterUi() {
    let box = document.getElementById('umSmartVehicleFilter');
    if (box) return box;

    const price = document.getElementById('priceRange');
    const row = price && price.closest('.row');
    const anchor = row || price;
    if (!anchor || !anchor.parentNode) return null;

    box = document.createElement('div');
    box.id = 'umSmartVehicleFilter';
    box.className = 'um-smart-filter';
    box.innerHTML = `
      <div class="um-smart-filter-head" id="umSmartFilterToggle" role="button" tabindex="0" aria-expanded="false" aria-controls="umSmartFilterBody">
        <div class="um-smart-filter-summary">
          <div class="um-smart-filter-title">ตัวกรองรถ</div>
          <div class="um-smart-filter-desc" id="umSmartFilterDesc">แตะเพื่อเปิดตัวกรอง ยี่ห้อ / รุ่น / สี</div>
        </div>
        <button class="um-smart-filter-toggle" type="button" aria-label="เปิดหรือซ่อนตัวกรองรถ">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 8l5 5 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
      <div class="um-smart-filter-body" id="umSmartFilterBody">
        <label class="um-smart-filter-field"><span>ยี่ห้อ</span><select id="umBrandFilter" class="um-smart-filter-select" aria-label="กรองตามยี่ห้อรถ"></select></label>
        <label class="um-smart-filter-field"><span>รุ่นรถ</span><select id="umModelFilter" class="um-smart-filter-select" aria-label="กรองตามรุ่นรถ"></select></label>
        <label class="um-smart-filter-field"><span>สีรถ</span><select id="colorFilter" class="um-smart-filter-select" aria-label="กรองตามสีรถ"></select></label>
        <button id="umSmartFilterReset" class="um-smart-filter-reset" type="button">ล้าง ยี่ห้อ / รุ่น / สี</button>
      </div>
    `;
    anchor.insertAdjacentElement('afterend', box);

    const toggleFilter = () => {
      const collapsed = !box.classList.contains('is-collapsed');
      setFilterCollapsed(collapsed, true);
    };

    const toggle = box.querySelector('#umSmartFilterToggle');
    if (toggle) {
      toggle.addEventListener('click', (event) => {
        if (event.target.closest('select')) return;
        toggleFilter();
      });
      toggle.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleFilter();
        }
      });
    }

    setFilterCollapsed(initialCollapsedState(), false);

    box.querySelector('#umBrandFilter').addEventListener('change', (event) => {
      selectedBrand = event.target.value || 'all';
      selectedModel = 'all';
      selectedColor = 'all';
      fillFilterOptions();
      apply();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    box.querySelector('#umModelFilter').addEventListener('change', (event) => {
      selectedModel = event.target.value || 'all';
      selectedColor = 'all';
      fillFilterOptions();
      apply();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    box.querySelector('#colorFilter').addEventListener('change', (event) => {
      selectedColor = event.target.value || 'all';
      fillFilterOptions();
      apply();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    box.querySelector('#umSmartFilterReset').addEventListener('click', () => {
      selectedBrand = 'all'; selectedModel = 'all'; selectedColor = 'all';
      fillFilterOptions();
      apply();
    });

    const input = document.getElementById('q');
    if (input) input.placeholder = 'ค้นหา ยี่ห้อ / รุ่น / ปี / สี / ราคา…';
    return box;
  }

  function filterSummaryText() {
    const brandText = selectedBrand === 'all' ? 'ทุกยี่ห้อ' : (document.getElementById('umBrandFilter')?.selectedOptions?.[0]?.textContent || 'ทุกยี่ห้อ');
    const modelText = selectedModel === 'all' ? 'ทุกรุ่น' : (document.getElementById('umModelFilter')?.selectedOptions?.[0]?.textContent || 'ทุกรุ่น');
    const colorText = selectedColor === 'all' ? 'ทุกสี' : (document.getElementById('colorFilter')?.selectedOptions?.[0]?.textContent || 'ทุกสี');
    return brandText + ' • ' + modelText + ' • ' + colorText;
  }

  function updateFilterSummary() {
    const box = document.getElementById('umSmartVehicleFilter');
    if (!box) return;
    const desc = box.querySelector('#umSmartFilterDesc');
    const toggle = box.querySelector('#umSmartFilterToggle');
    if (desc) {
      desc.textContent = box.classList.contains('is-collapsed')
        ? filterSummaryText()
        : 'เลือก ยี่ห้อ / รุ่น / สี เพื่อค้นหารถได้เร็วขึ้น';
    }
    if (toggle) toggle.setAttribute('aria-expanded', box.classList.contains('is-collapsed') ? 'false' : 'true');
  }

  function initialCollapsedState() {
    try {
      const saved = localStorage.getItem('um_showroom_filter_collapsed');
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch (_) {}
    return window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
  }

  function setFilterCollapsed(collapsed, persist) {
    const box = document.getElementById('umSmartVehicleFilter');
    if (!box) return;
    box.classList.toggle('is-collapsed', !!collapsed);
    if (persist) {
      try { localStorage.setItem('um_showroom_filter_collapsed', collapsed ? '1' : '0'); } catch (_) {}
    }
    updateFilterSummary();
  }

  function allFilterSummaryText() {
    const q = clean(document.getElementById('q')?.value);
    const parts = [];
    if (q) parts.push('ค้นหา: ' + q);
    if (selectedBrand !== 'all') parts.push(document.getElementById('umBrandFilter')?.selectedOptions?.[0]?.textContent || 'เลือกยี่ห้อ');
    if (selectedModel !== 'all') parts.push(document.getElementById('umModelFilter')?.selectedOptions?.[0]?.textContent || 'เลือกรุ่น');
    if (selectedColor !== 'all') parts.push(document.getElementById('colorFilter')?.selectedOptions?.[0]?.textContent || 'เลือกสี');
    return parts.length ? parts.join(' • ') : 'ค้นหา ราคา ยี่ห้อ รุ่น และสี';
  }

  function updateAllFilterSummary() {
    const shell = document.getElementById('umAllFilterShell');
    if (!shell) return;
    const desc = shell.querySelector('#umAllFilterDesc');
    const button = shell.querySelector('#umAllFilterToggle');
    if (desc) desc.textContent = allFilterSummaryText();
    if (button) button.setAttribute('aria-expanded', shell.classList.contains('is-collapsed') ? 'false' : 'true');
  }

  function setAllFiltersCollapsed(collapsed, persist) {
    const shell = document.getElementById('umAllFilterShell');
    if (!shell) return;
    shell.classList.toggle('is-collapsed', !!collapsed);
    if (persist) {
      try { localStorage.setItem('um_showroom_all_filters_collapsed', collapsed ? '1' : '0'); } catch (_) {}
    }
    updateAllFilterSummary();
  }

  function initialAllFiltersCollapsed() {
    try {
      const saved = localStorage.getItem('um_showroom_all_filters_collapsed');
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch (_) {}
    return !!(window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
  }

  function commonAncestor(nodes) {
    const valid = nodes.filter(Boolean);
    if (!valid.length) return null;
    let current = valid[0];
    while (current && current !== document.body) {
      if (valid.every((node) => current.contains(node))) return current;
      current = current.parentElement;
    }
    return document.body;
  }

  function childUnder(node, ancestor) {
    let current = node;
    while (current && current.parentElement !== ancestor) current = current.parentElement;
    return current;
  }

  function ensureAllFiltersUi() {
    if (document.querySelector('.header-search #q')) return null;
    let shell = document.getElementById('umAllFilterShell');
    if (shell) return shell;

    const q = document.getElementById('q');
    const price = document.getElementById('priceRange');
    const reset = document.getElementById('resetAll');
    const smart = document.getElementById('umSmartVehicleFilter');
    const grid = document.getElementById('grid');
    const anchors = [q, price, reset, smart].filter(Boolean);
    if (!q || !anchors.length) return null;

    let content = null;
    let candidate = q.parentElement;
    while (candidate && candidate !== document.body) {
      if (anchors.every((node) => candidate.contains(node)) && !(grid && candidate.contains(grid))) {
        content = candidate;
        break;
      }
      candidate = candidate.parentElement;
    }

    shell = document.createElement('section');
    shell.id = 'umAllFilterShell';
    shell.className = 'um-all-filter-shell';
    shell.innerHTML = `
      <button id="umAllFilterToggle" class="um-all-filter-toggle" type="button" aria-expanded="false" aria-controls="umAllFilterBody">
        <span class="um-all-filter-copy"><span class="um-all-filter-title">ค้นหาและกรองรถ</span><span id="umAllFilterDesc" class="um-all-filter-desc">ค้นหา ราคา ยี่ห้อ รุ่น และสี</span></span>
        <span class="um-all-filter-arrow"><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 8l5 5 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </button>
    `;

    if (content) {
      content.parentNode.insertBefore(shell, content);
      content.id = content.id || 'umAllFilterBody';
      content.classList.add('um-all-filter-body');
      content.setAttribute('aria-label', 'ตัวเลือกค้นหาและกรองรถ');
      shell.appendChild(content);
    } else {
      const end = reset || smart || price || q;
      const parent = commonAncestor([q, end]);
      if (!parent || parent === document.body) return null;
      const startChild = childUnder(q, parent);
      const endChild = childUnder(end, parent);
      if (!startChild || !endChild) return null;
      const children = [...parent.children];
      let startIndex = children.indexOf(startChild);
      let endIndex = children.indexOf(endChild);
      if (startIndex > endIndex) [startIndex, endIndex] = [endIndex, startIndex];
      const body = document.createElement('div');
      body.id = 'umAllFilterBody';
      body.className = 'um-all-filter-body';
      parent.insertBefore(shell, children[startIndex]);
      shell.appendChild(body);
      children.slice(startIndex, endIndex + 1).forEach((node) => body.appendChild(node));
    }

    const toggle = shell.querySelector('#umAllFilterToggle');
    toggle?.addEventListener('click', (event) => {
      event.preventDefault();
      const willOpen = shell.classList.contains('is-collapsed');
      setAllFiltersCollapsed(!willOpen, true);
      document.dispatchEvent(new CustomEvent('um:all-filters-toggle', {
        detail: { open: willOpen }
      }));
    });

    const input = document.getElementById('q');
    input?.addEventListener('input', updateAllFilterSummary, { passive: true });
    // On mobile, submitting the search from the keyboard should reveal the
    // results immediately instead of leaving the full filter panel in front
    // of the car cards. The compact summary remains available to reopen it.
    const collapseAfterMobileSearch = () => {
      if (!window.matchMedia('(max-width: 768px)').matches) return;
      window.setTimeout(() => {
        if (document.activeElement === input) input.blur();
        setAllFiltersCollapsed(true, true);
      }, 0);
    };
    input?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') collapseAfterMobileSearch();
    });
    input?.addEventListener('search', () => {
      if (input.value.trim()) collapseAfterMobileSearch();
    });
    input?.addEventListener('blur', () => {
      if (input.value.trim()) collapseAfterMobileSearch();
    });
    setAllFiltersCollapsed(initialAllFiltersCollapsed(), false);
    return shell;
  }

  function fillSelect(select, allLabel, total, options, selected) {
    if (!select) return;
    select.innerHTML = '<option value="all">' + escapeText(allLabel) + ' (' + total + ')</option>' + options.map((item) =>
      '<option value="' + escapeText(item.key) + '">' + escapeText(item.label) + ' (' + item.count + ')</option>'
    ).join('');
    select.value = options.some((item) => item.key === selected) ? selected : 'all';
  }

  function fillFilterOptions() {
    const box = ensureFilterUi();
    if (!box || typeof ALL === 'undefined' || !Array.isArray(ALL)) return;

    const source = ALL;
    const brands = groupedOptions(source, brandName);
    if (selectedBrand !== 'all' && !brands.some((item) => item.key === selectedBrand)) {
      selectedBrand = 'all'; selectedModel = 'all'; selectedColor = 'all';
    }

    const brandCars = filterByBrand(source);
    const models = groupedOptions(brandCars, modelName);
    if (selectedModel !== 'all' && !models.some((item) => item.key === selectedModel)) {
      selectedModel = 'all'; selectedColor = 'all';
    }

    const modelCars = filterByModel(brandCars);
    const colorMap = new Map();
    modelCars.forEach((car) => {
      const label = colorGroup(car);
      if (!label) return;
      colorMap.set(label, (colorMap.get(label) || 0) + 1);
    });
    const colorKeys = COLOR_ORDER.filter((key) => colorMap.has(key));
    const extraKeys = [...colorMap.keys()].filter((key) => !COLOR_ORDER.includes(key)).sort((a, b) => a.localeCompare(b, 'th'));
    const colors = colorKeys.concat(extraKeys).map((label) => ({ key: label, label, count: colorMap.get(label) || 0 }));
    if (selectedColor !== 'all' && !colorMap.has(selectedColor)) selectedColor = 'all';

    fillSelect(document.getElementById('umBrandFilter'), 'ทุกยี่ห้อ', source.length, brands, selectedBrand);
    fillSelect(document.getElementById('umModelFilter'), 'ทุกรุ่น', brandCars.length, models, selectedModel);
    fillSelect(document.getElementById('colorFilter'), 'ทุกสี', modelCars.length, colors, selectedColor);

    const modelSelect = document.getElementById('umModelFilter');
    const colorSelect = document.getElementById('colorFilter');
    if (modelSelect) modelSelect.disabled = models.length === 0;
    if (colorSelect) colorSelect.disabled = colors.length === 0;
    box.classList.toggle('has-selection', selectedBrand !== 'all' || selectedModel !== 'all' || selectedColor !== 'all');
    updateFilterSummary();
    updateAllFilterSummary();
  }

  function dotStyle(group) {
    return 'background:' + (COLOR_DOTS[group] || COLOR_DOTS['อื่น ๆ']);
  }

  function annotateCards() {
    try {
      const start = Math.max(0, ((Number(page) || 1) - 1) * (Number(PAGE_SIZE) || 40));
      const rows = VIEW.slice(start, start + (Number(PAGE_SIZE) || 40));
      document.querySelectorAll('#grid .card').forEach((card, index) => {
        const car = rows[index];
        const name = colorName(car);
        if (!name) return;
        const meta = card.querySelector('.card-meta');
        if (!meta || meta.querySelector('[data-um-color]')) return;
        const tag = document.createElement('span');
        tag.className = 'showroom-color-tag';
        tag.dataset.umColor = '1';
        tag.innerHTML = '<i class="showroom-color-dot" style="' + dotStyle(colorGroup(car)) + '"></i>สี ' + escapeText(name);
        meta.appendChild(tag);
      });
    } catch (error) {
      console.warn('[showroom-smart-filter] annotate cards:', error);
    }
  }

  function annotateDetail() {
    try {
      const name = colorName(cur);
      const specs = document.querySelector('#sheet .specs, .sheet .specs');
      if (!name || !specs || specs.querySelector('[data-um-color-spec]')) return;
      const spec = document.createElement('div');
      spec.className = 'spec showroom-color-spec';
      spec.dataset.umColorSpec = '1';
      spec.innerHTML = '<span>สีรถ</span><b><i class="showroom-color-dot" style="' + dotStyle(colorGroup(cur)) + '"></i>' + escapeText(name) + '</b>';
      specs.appendChild(spec);
    } catch (error) {
      console.warn('[showroom-smart-filter] annotate detail:', error);
    }
  }

  function carMatchesFilters(car) {
    if (selectedBrand !== 'all' && keyOf(brandName(car)) !== selectedBrand) return false;
    if (selectedModel !== 'all' && keyOf(modelName(car)) !== selectedModel) return false;
    if (selectedColor !== 'all' && colorGroup(car) !== selectedColor) return false;
    return true;
  }

  function install() {
    if (installed) return true;
    try {
      if (typeof apply !== 'function' || typeof renderGrid !== 'function' || typeof renderSheet !== 'function') return false;
      if (typeof ALL === 'undefined' || typeof VIEW === 'undefined') return false;

      const baseApply = apply;
      const baseRenderGrid = renderGrid;
      const baseRenderSheet = renderSheet;

      renderGrid = function () {
        const result = baseRenderGrid.apply(this, arguments);
        annotateCards();
        return result;
      };

      renderSheet = function () {
        const result = baseRenderSheet.apply(this, arguments);
        annotateDetail();
        return result;
      };

      apply = function () {
        const sourceCars = ALL;
        const sourceQuery = query;
        const normalizedQuery = String(sourceQuery || '').trim().toLowerCase();
        try {
          ALL = sourceCars.filter((car) => {
            if (!carMatchesFilters(car)) return false;
            if (normalizedQuery && !searchBlob(car).includes(normalizedQuery)) return false;
            return true;
          });
          query = '';
          return baseApply.apply(this, arguments);
        } finally {
          ALL = sourceCars;
          query = sourceQuery;
          fillFilterOptions();
        }
      };

      document.addEventListener('click', (event) => {
        if (!event.target.closest('#resetAll')) return;
        selectedBrand = 'all'; selectedModel = 'all'; selectedColor = 'all';
        fillFilterOptions();
      }, true);

      injectStyles();
      ensureFilterUi();
      fillFilterOptions();
      ensureAllFiltersUi();
      updateAllFilterSummary();
      installed = true;

      if (Array.isArray(ALL) && ALL.length) apply();
      return true;
    } catch (error) {
      console.error('[showroom-smart-filter] install failed:', error);
      return false;
    }
  }

  let attempts = 0;
  const timer = setInterval(() => {
    attempts += 1;
    if (install() || attempts >= 100) clearInterval(timer);
  }, 200);
})();

/* Weekly featured cars belong to the landing page only.
   Keep the section hidden on page 2+ without changing the normal car pager. */
(function () {
  'use strict';

  let installed = false;

  function isFirstPage() {
    try { return (Number(page) || 1) === 1; } catch (_) { return true; }
  }

  function syncFeaturedVisibility() {
    const section = document.getElementById('featured');
    if (!section) return;
    if (!isFirstPage()) section.hidden = true;
    else if (section.innerHTML.trim()) section.hidden = false;
  }

  function installFirstPageFeaturedGuard() {
    if (installed) return true;
    try {
      if (typeof renderGrid !== 'function' || typeof renderFeatured !== 'function') return false;

      const baseRenderGrid = renderGrid;
      const baseRenderFeatured = renderFeatured;

      renderGrid = function () {
        const result = baseRenderGrid.apply(this, arguments);
        syncFeaturedVisibility();
        return result;
      };

      renderFeatured = function () {
        if (!isFirstPage()) {
          const section = document.getElementById('featured');
          if (section) section.hidden = true;
          return;
        }
        const result = baseRenderFeatured.apply(this, arguments);
        syncFeaturedVisibility();
        return result;
      };

      installed = true;
      syncFeaturedVisibility();
      return true;
    } catch (error) {
      console.error('[showroom-featured-first-page] install failed:', error);
      return false;
    }
  }

  let attempts = 0;
  const timer = setInterval(() => {
    attempts += 1;
    if (installFirstPageFeaturedGuard() || attempts >= 100) clearInterval(timer);
  }, 200);
})();

/* Current-main stability hardening.
   Keep the newer mobile filter behavior intact while fixing the stale summary
   query/re-render work and adding lightweight accessibility metadata. */
(function () {
  'use strict';

  let installed = false;
  const SAFE_SUMMARY_COLUMNS = [
    'id','license_plate','brand','model','sub_model','year','price','original_price',
    'is_hot','mileage','engine','gear','description','created_at','cover_image_url',
    'color_group','color_name'
  ].join(',');

  function enhanceAccessibility() {
    const labels = [
      ['q', 'ค้นหารถ'],
      ['priceRange', 'ช่วงราคา'],
      ['sort', 'เรียงลำดับรถ'],
      ['monthlyBudget', 'งบผ่อนต่อเดือน'],
      ['vehicleType', 'ประเภทรถ'],
      ['gearFilter', 'เกียร์'],
      ['fuelFilter', 'เชื้อเพลิง'],
      ['yearMin', 'ปีรถตั้งแต่'],
      ['yearMax', 'ปีรถไม่เกิน'],
      ['maxMileage', 'เลขไมล์สูงสุด'],
      ['seatFilter', 'จำนวนที่นั่งขั้นต่ำ']
    ];

    labels.forEach(([id, label]) => {
      const field = document.getElementById(id);
      if (!field) return;
      if (!field.getAttribute('aria-label')) field.setAttribute('aria-label', label);
      const fieldLabel = field.closest('.adv-field')?.querySelector('label');
      if (fieldLabel && !fieldLabel.getAttribute('for')) fieldLabel.setAttribute('for', id);
    });

    const resultCount = document.getElementById('resultCount');
    if (resultCount) resultCount.setAttribute('aria-live', 'polite');

    const compactCount = document.getElementById('toolsCompactCount');
    if (compactCount) compactCount.setAttribute('aria-live', 'polite');

    const toast = document.getElementById('toast');
    if (toast) {
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
    }

    const logo = document.getElementById('hdLogo');
    if (logo) {
      if (!logo.getAttribute('src')) logo.src = 'https://raw.githubusercontent.com/umhomecar/logoimages/main/88.png';
      logo.alt = 'โลโก้อัมโฮมคาร์';
      logo.setAttribute('width', '42');
      logo.setAttribute('height', '42');
    }
  }

  function installStabilityHardening() {
    if (installed) return true;
    try {
      if (typeof fetchCarSummaryBatch !== 'function' || typeof loadRemainingCarSummaries !== 'function') return false;
      if (typeof populateYearOptions !== 'function' || typeof apply !== 'function') return false;

      fetchCarSummaryBatch = async function (from) {
        const to = from + SUMMARY_BATCH_SIZE - 1;
        let result = await db.from('public_cars')
          .select(SAFE_SUMMARY_COLUMNS)
          .order('created_at', { ascending: false })
          .range(from, to);

        if (result.error) {
          console.warn('[showroom-stability] summary query fallback', result.error.message || result.error);
          result = await db.from('public_cars')
            .select('*')
            .order('created_at', { ascending: false })
            .range(from, to);
        }
        return result;
      };

      loadRemainingCarSummaries = async function () {
        let from = ALL.length;
        let changed = false;
        const existing = new Set(ALL.map((car) => String(car.id)));

        try {
          while (!summariesComplete) {
            const { data, error } = await fetchCarSummaryBatch(from);
            if (error) throw error;
            const rows = data || [];

            rows.forEach((car) => {
              const id = String(car.id);
              if (existing.has(id)) return;
              existing.add(id);
              ALL.push(enrichCar({ ...car, images: [], _rnd: Math.random(), _detailsLoaded: false }));
              changed = true;
            });

            from += rows.length;
            summariesComplete = rows.length < SUMMARY_BATCH_SIZE;
            if (!rows.length) break;
          }
        } catch (error) {
          summariesComplete = true;
          console.warn('[car summaries]', error);
        } finally {
          if (changed) populateYearOptions();
          apply({ preservePage: true });
        }
      };

      enhanceAccessibility();
      installed = true;
      return true;
    } catch (error) {
      console.error('[showroom-stability] install failed:', error);
      return false;
    }
  }

  if (!installStabilityHardening()) {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      if (installStabilityHardening() || attempts >= 50) clearInterval(timer);
    }, 50);
  }
})();
