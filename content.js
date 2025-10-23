(() => {
  const DATA_URL =
    "https://zerotrac.github.io/leetcode_problem_rating/data.json";
  const FLOAT_SIZE = 28;
  const PAGE_SIZE = 10;

  if (window.__lc_quick_search_injected) return;
  window.__lc_quick_search_injected = true;

  let allData = [];
  let filteredData = [];
  let sidebarOpen = false;
  let currentPage = 1;

  // ---------- 样式 ----------
  const css = `
  .lc-qs-float {
    position: fixed; right: 0; top: calc(25% - ${FLOAT_SIZE / 2}px);
    width: ${FLOAT_SIZE}px; height: ${FLOAT_SIZE}px;
    border-radius: 50%;
    box-shadow: 0 6px 18px rgba(0,0,0,0.25);
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; z-index: 999999;
    transition: transform 220ms ease;
  }
  .lc-qs-float:hover { transform: translateX(-6px); }
  .lc-qs-float .lc-icon { width: 28px; height: 28px; fill: #fff; }

  .lc-qs-float img {
    object-fit: cover;
  }

  .lc-qs-sidebar {
    position: fixed; right: 0; top: 0; height: 100vh; width: 420px;
    transform: translateX(100%);
    transition: transform 260ms cubic-bezier(.2,.9,.2,1);
    z-index: 999995; box-shadow: -6px 0 30px rgba(0,0,0,0.25);
    background: #fff; display: flex; flex-direction: column;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto;
  }
  .lc-qs-sidebar.open { transform: translateX(0); }

  .lc-qs-header { padding: 14px; display: flex; flex-direction: column; gap: 8px;
    border-bottom: 1px solid rgba(0,0,0,0.06);
    background: linear-gradient(180deg,#ffffff,#fbfbfd);
  }
  .lc-qs-row { display: flex; gap: 8px; }
  .lc-qs-input {
    flex: 1; padding: 8px 10px; border-radius: 8px;
    border: 1px solid rgba(0,0,0,0.08); font-size: 13px;
  }
  .lc-qs-button {
    padding: 8px 10px; border-radius: 8px; background: #2563eb;
    color: white; border: none; cursor: pointer; font-size: 13px;
  }
  .lc-qs-button:active { transform: translateY(1px); }
  .lc-qs-content { padding: 12px; overflow: auto; flex: 1; }

  table.lc-qs-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.lc-qs-table th, table.lc-qs-table td {
    padding: 8px 6px; border-bottom: 1px solid rgba(0,0,0,0.05);
  }
  table.lc-qs-table th { text-align: left; font-weight: 600; background: #fafafa; }

  .lc-rating-bar {
    height: 8px; border-radius: 4px; width: 100%;
    background: linear-gradient(90deg,#10b981,#f59e0b,#ef4444);
    position: relative; overflow: hidden;
  }
  .lc-rating-bar::after {
    content: ""; position: absolute; left: 0; top: 0; bottom: 0;
    width: var(--rating-percent, 0%); background: rgba(255,255,255,0.25);
  }

  .lc-pagination { display: flex; justify-content: center; align-items: center;
    gap: 8px; padding: 12px 0; font-size: 13px; color: #374151;
  }
  .lc-page-btn {
    border: 1px solid #ddd; padding: 4px 8px; border-radius: 6px;
    cursor: pointer; background: #f9fafb;
  }
  .lc-page-btn:hover { background: #e5e7eb; }
  .lc-page-btn.disabled { opacity: 0.4; cursor: not-allowed; }
  .lc-page-info { font-size: 12px; color: #6b7280; }
  `;

  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  // ---------- DOM ----------
  const floatBtn = document.createElement("div");
  floatBtn.className = "lc-qs-float";
  floatBtn.innerHTML = `<img src="${chrome.runtime.getURL(
    "logo.png"
  )}" alt="logo" style="width: 100%; height: 100%; border-radius: 50%;" />`;

  const sidebar = document.createElement("aside");
  sidebar.className = "lc-qs-sidebar";
  sidebar.innerHTML = `
    <div class="lc-qs-header">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong>LeetCode 快速查</strong>
        <div style="display:flex;gap:6px;">
          <button id="lc-qs-reset" class="lc-qs-button" style="background:#6b7280;">重置</button>
          <button id="lc-qs-refresh" class="lc-qs-button">刷新</button>
        </div>
      </div>
      <div class="lc-qs-row">
        <input id="lc-qs-keyword" class="lc-qs-input" placeholder="题号或题目中文名称（回车搜索）"/>
      </div>
      <div class="lc-qs-row">
        <input id="lc-qs-min" class="lc-qs-input" placeholder="Rating 最小" type="number"/>
        <input id="lc-qs-max" class="lc-qs-input" placeholder="Rating 最大" type="number"/>
        <button id="lc-qs-apply" class="lc-qs-button">筛选</button>
      </div>
    </div>
    <div class="lc-qs-content">
      <div id="lc-qs-empty" style="text-align:center;padding:16px;color:#6b7280;">加载中...</div>
      <div style="display:none;" id="lc-qs-table-wrap">
        <table class="lc-qs-table">
          <thead>
            <tr>
              <th>ID</th><th>题目中文名称</th><th>竞赛名称</th><th>难度</th><th>Rating</th>
            </tr>
          </thead>
          <tbody id="lc-qs-tbody"></tbody>
        </table>
        <div class="lc-pagination">
          <button id="lc-prev" class="lc-page-btn">上一页</button>
          <span id="lc-page-info" class="lc-page-info">1 / 1</span>
          <button id="lc-next" class="lc-page-btn">下一页</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(sidebar);
  document.body.appendChild(floatBtn);

  const kwInput = sidebar.querySelector("#lc-qs-keyword");
  const minInput = sidebar.querySelector("#lc-qs-min");
  const maxInput = sidebar.querySelector("#lc-qs-max");
  const applyBtn = sidebar.querySelector("#lc-qs-apply");
  const refreshBtn = sidebar.querySelector("#lc-qs-refresh");
  const resetBtn = sidebar.querySelector("#lc-qs-reset");
  const tbody = sidebar.querySelector("#lc-qs-tbody");
  const empty = sidebar.querySelector("#lc-qs-empty");
  const wrap = sidebar.querySelector("#lc-qs-table-wrap");
  const prevBtn = sidebar.querySelector("#lc-prev");
  const nextBtn = sidebar.querySelector("#lc-next");
  const pageInfo = sidebar.querySelector("#lc-page-info");

  // ---------- 事件 ----------
  floatBtn.addEventListener("click", () => {
    sidebarOpen = !sidebarOpen;
    sidebar.classList.toggle("open");

    // ✅ 如果是打开状态，检测当前题目
    if (sidebarOpen) {
      const currentProblem = detectCurrentProblemId();
      if (currentProblem) {
        // 自动填写输入框
        kwInput.value = currentProblem;

        // 调用现有筛选逻辑
        applyFilter();
      }
    }
  });

  // ---------- 辅助函数 ----------
  const sanitize = (v) => String(v ?? "").trim();
  const getRating = (i) => Number(i.Rating ?? i.RatingNum ?? NaN);

  const renderPage = (page = 1) => {
    const total = filteredData.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    page = Math.min(Math.max(1, page), totalPages);
    currentPage = page;

    tbody.innerHTML = "";
    if (!total) {
      empty.style.display = "block";
      empty.textContent = "没有符合条件的结果";
      wrap.style.display = "none";
      return;
    }

    wrap.style.display = "block";
    empty.style.display = "none";
    const slice = filteredData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    slice.forEach((item) => {
      const id = sanitize(item.ID ?? item.Id ?? item.id ?? "");
      const titleZH = sanitize(
        item.TitleZH ?? item.titleZh ?? item.Title ?? ""
      );
      const contest = sanitize(item.ContestID_zh ?? item.contestID_zh ?? "-");
      const rating = getRating(item);
      const diff = item.ProblemIndex;

      const tr = document.createElement("tr");
      const link = document.createElement("a");
      link.textContent = id;
      link.href = `https://leetcode.cn/problems/${sanitize(
        item.TitleSlug ?? item.slug ?? ""
      )}`;
      link.target = "_blank";
      link.style.color = "#2563eb";
      link.style.textDecoration = "none";

      tr.innerHTML = `
        <td></td>
        <td>${titleZH}</td>
        <td>${contest}</td>
        <td><span style="font-weight:600;">${diff}</span></td>
        <td>${isNaN(rating) ? "-" : parseInt(rating)}</td>
      `;
      tr.children[0].appendChild(link);
      tbody.appendChild(tr);
    });

    // 更新分页状态
    pageInfo.textContent = `${page} / ${totalPages}`;
    prevBtn.classList.toggle("disabled", page <= 1);
    nextBtn.classList.toggle("disabled", page >= totalPages);
  };

  const applyFilter = () => {
    const kw = kwInput.value.trim().toLowerCase();
    const min = minInput.value ? Number(minInput.value) : null;
    const max = maxInput.value ? Number(maxInput.value) : null;

    filteredData = allData.filter((i) => {
      const id = String(i.ID ?? i.Id ?? i.id ?? "");
      const title = String(i.TitleZH ?? i.titleZh ?? "").toLowerCase();
      const slug = String(i.TitleSlug ?? i.titleSlug ?? "").toLowerCase();
      const rating = getRating(i);
      if (kw && !id.includes(kw) && !title.includes(kw) && !slug.includes(kw))
        return false;
      if (min != null && (isNaN(rating) || rating < min)) return false;
      if (max != null && (isNaN(rating) || rating > max)) return false;
      return true;
    });

    filteredData.sort((a, b) => Number(b.ID ?? 0) - Number(a.ID ?? 0));
    renderPage(1);
  };

  const resetFilter = () => {
    kwInput.value = "";
    minInput.value = "";
    maxInput.value = "";
    filteredData = [...allData];
    filteredData.sort((a, b) => Number(b.ID ?? 0) - Number(a.ID ?? 0));
    renderPage(1);
  };

  prevBtn.onclick = () => renderPage(currentPage - 1);
  nextBtn.onclick = () => renderPage(currentPage + 1);
  applyBtn.onclick = applyFilter;
  refreshBtn.onclick = () => fetchData(true);
  resetBtn.onclick = resetFilter;
  [kwInput, minInput, maxInput].forEach((inp) =>
    inp.addEventListener("keydown", (e) => e.key === "Enter" && applyFilter())
  );

  async function fetchData() {
    empty.style.display = "block";
    empty.textContent = "加载中...";
    try {
      const res = await fetch(DATA_URL, { cache: "no-cache" });
      const json = await res.json();
      allData = Array.isArray(json) ? json : json.data || Object.values(json);
      resetFilter();
    } catch (_e) {
      empty.textContent = "数据加载失败";
    }
  }

  // 检查是否在题目详情页
  function detectCurrentProblemId() {
    const url = window.location.href;

    // 1️⃣ 如果是题目详情页，比如 https://leetcode.cn/problems/two-sum/description/
    const match = url.match(/leetcode\.cn\/problems\/([^/]+)/);
    if (match) {
      const slug = match[1];
      return slug; // 返回题目英文 slug
    }

    // 2️⃣ 或者从页面标题提取中文题目
    const titleNode = document.querySelector('h1[data-cy="question-title"]');
    if (titleNode) {
      const titleText = titleNode.textContent.trim();
      return titleText;
    }

    return null;
  }

  fetchData();
})();
