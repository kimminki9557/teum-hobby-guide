(() => {
  const hobbies = window.HOBBIES;
  const categories = ["전체", ...new Set(hobbies.map((hobby) => hobby.category))];
  const state = { query: "", category: "전체", favoritesOnly: false, favorites: readFavorites() };
  const $ = (selector) => document.querySelector(selector);
  const list = $("#hobby-list-content");
  const listPage = $("#hobby-list");
  const detailPage = $("#hobby-detail");
  const hero = $("#hero");
  const closingNote = $("#closing-note");
  let toastTimer;

  function readFavorites() {
    try { const value = JSON.parse(localStorage.getItem("teum-favorites") || "[]"); return Array.isArray(value) ? value : []; }
    catch { return []; }
  }
  function showToast(message) {
    let toast = $("#toast");
    if (!toast) { toast = document.createElement("div"); toast.id = "toast"; toast.className = "toast"; toast.setAttribute("role", "status"); document.body.append(toast); }
    toast.textContent = message; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
  }
  function saveFavorites() {
    try { localStorage.setItem("teum-favorites", JSON.stringify(state.favorites)); }
    catch { showToast("브라우저 저장 공간을 사용할 수 없어 즐겨찾기는 이번 방문에만 유지돼요."); }
  }
  function renderFilters() {
    $("#category-filters").innerHTML = categories.map((category) => `<button type="button" class="filter-chip ${state.category === category ? "active" : ""}" data-category="${category}" aria-pressed="${state.category === category}">${category}</button>`).join("");
  }
  function matches(hobby) {
    const text = `${hobby.name} ${hobby.category} ${hobby.tagline} ${hobby.tags}`.toLocaleLowerCase("ko");
    return (!state.query || text.includes(state.query.toLocaleLowerCase("ko"))) && (state.category === "전체" || hobby.category === state.category) && (!state.favoritesOnly || state.favorites.includes(hobby.id));
  }
  function renderCards() {
    const filtered = hobbies.filter(matches);
    $("#result-count").textContent = filtered.length;
    $("#favorite-count").textContent = state.favorites.length;
    $("#favorites-toggle").setAttribute("aria-pressed", String(state.favoritesOnly));
    $("#favorites-toggle").classList.toggle("active", state.favoritesOnly);
    $("#favorites-toggle").querySelector("span").textContent = state.favoritesOnly ? "♥" : "♡";
    list.innerHTML = filtered.map((hobby) => {
      const favorite = state.favorites.includes(hobby.id);
      return `<article class="hobby-card"><a class="card-main" href="#hobby/${hobby.id}" aria-label="${hobby.name} 상세 안내 보기"><span class="card-visual ${hobby.color}"><span class="card-icon" aria-hidden="true">${hobby.icon}</span><span class="card-category">${hobby.category}</span><span class="card-decoration" aria-hidden="true">✳</span></span><span class="card-content"><span class="card-title-row"><span class="card-title">${hobby.name}</span><span class="card-arrow" aria-hidden="true">↗</span></span><span class="card-tagline">${hobby.tagline}</span><span class="card-meta"><span><small>난이도</small><b>${hobby.difficulty}</b></span><span><small>필요 시간</small><b>${hobby.time}</b></span></span><span class="card-cost"><span>시작 비용</span><b>${hobby.cost}</b></span></span></a><button type="button" class="favorite-button ${favorite ? "saved" : ""}" data-favorite="${hobby.id}" aria-label="${hobby.name} ${favorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}" aria-pressed="${favorite}">${favorite ? "♥" : "♡"}</button></article>`;
    }).join("");
    $("#empty-state").hidden = filtered.length > 0;
    list.hidden = filtered.length === 0;
    renderFilters();
  }
  function bullet(items) { return `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`; }
  function detailMarkup(hobby) {
    const favorite = state.favorites.includes(hobby.id);
    return `<div class="detail-wrap"><a class="back-link" href="#hobby-list">← 취미 목록으로</a><header class="detail-hero ${hobby.color}"><span class="detail-icon" aria-hidden="true">${hobby.icon}</span><p class="detail-category">${hobby.category} · ${hobby.difficulty}</p><h1>${hobby.name}</h1><p class="detail-tagline">${hobby.tagline}</p><div class="detail-stats"><span><small>난이도</small><b>${hobby.difficulty}</b></span><span><small>필요 시간</small><b>${hobby.time}</b></span><span><small>시작 비용</small><b>${hobby.cost}</b></span></div></header><button type="button" class="detail-favorite ${favorite ? "saved" : ""}" data-favorite="${hobby.id}" aria-pressed="${favorite}">${favorite ? "♥ 즐겨찾기 저장됨" : "♡ 즐겨찾기에 저장"}</button><p class="estimate-note">시간과 비용은 한국에서의 초보자용 대략적인 예시예요. 지역, 보유 장비와 재료에 따라 달라질 수 있어요.</p><div class="detail-body"><section class="detail-section"><h2><span>01</span> 이런 사람에게 잘 맞을 수 있어요</h2><p>${hobby.fit}</p></section><section class="detail-section"><h2><span>02</span> 시작할 때 필요한 준비물</h2><div class="supply-columns"><div><h3>꼭 필요한 것</h3>${bullet(hobby.essential)}</div><div><h3>나중에 사도 되는 것</h3>${bullet(hobby.later)}</div></div></section><section class="detail-tip"><span aria-hidden="true">✳</span><div><h2>적은 비용으로 시작하기</h2><p>${hobby.lowCost}</p></div></section><section class="detail-section"><h2><span>03</span> 첫날 해볼 활동</h2><p>${hobby.firstDay}</p></section><section class="detail-section"><h2><span>04</span> 첫 7일 계획</h2><ol class="day-plan">${hobby.plan.map((item, index) => `<li><span>DAY ${index + 1}</span><p>${item}</p></li>`).join("")}</ol></section><section class="detail-section"><h2><span>05</span> 자주 하는 실수와 팁</h2><p>${hobby.mistakes}</p></section><section class="detail-safety"><h2>안전·위생 주의사항</h2><p>${hobby.safety}</p></section><section class="detail-next"><h2>다음 단계</h2><p>${hobby.nextStep}</p></section></div><a class="back-button" href="#hobby-list">취미 목록으로 돌아가기</a></div>`;
  }
  function route() {
    const match = location.hash.match(/^#hobby\/([a-z0-9-]+)$/i);
    if (match) {
      const hobby = hobbies.find((item) => item.id === match[1]);
      hero.hidden = true; listPage.hidden = true; closingNote.hidden = true; detailPage.hidden = false;
      document.body.classList.add("detail-mode");
      if (hobby) { detailPage.innerHTML = detailMarkup(hobby); document.title = `${hobby.name} 시작 가이드 | 틈`; }
      else { detailPage.innerHTML = `<div class="detail-wrap not-found"><span aria-hidden="true">☁</span><h1>아직 등록되지 않은 취미예요</h1><p>취미 목록으로 돌아가 다른 가이드를 살펴보세요.</p><a class="back-button" href="#hobby-list">취미 목록으로 돌아가기</a></div>`; document.title = "취미를 찾을 수 없어요 | 틈"; }
      window.scrollTo(0, 0);
    } else {
      hero.hidden = false; listPage.hidden = false; closingNote.hidden = false; detailPage.hidden = true;
      document.body.classList.remove("detail-mode"); document.title = "틈, 취미를 시작하는 시간";
    }
  }
  function toggleFavorite(id) {
    state.favorites = state.favorites.includes(id) ? state.favorites.filter((item) => item !== id) : [...state.favorites, id];
    saveFavorites(); renderCards();
    if (location.hash === `#hobby/${id}`) detailPage.innerHTML = detailMarkup(hobbies.find((item) => item.id === id));
  }

  const mbtiIdeas = {
    ISTJ:["plants","boardgames","origami"], ISFJ:["plants","knitting","baking"], INFJ:["writing","drawing","plants"], INTJ:["boardgames","writing","photography"],
    ISTP:["origami","running","photography"], ISFP:["drawing","photography","plants"], INFP:["writing","drawing","knitting"], INTP:["boardgames","origami","writing"],
    ESTP:["running","photography","boardgames"], ESFP:["baking","photography","boardgames"], ENFP:["writing","drawing","boardgames"], ENTP:["boardgames","writing","photography"],
    ESTJ:["plants","baking","boardgames"], ESFJ:["baking","plants","ukulele"], ENFJ:["writing","boardgames","plants"], ENTJ:["running","boardgames","photography"]
  };
  const hobbyTraits = {
    drawing:["creative","calm"], photography:["creative","explore"], baking:["make","creative","share"], running:["active","explore"], ukulele:["creative","share"],
    knitting:["calm","make"], plants:["calm","care","explore"], writing:["creative","calm"], origami:["make","creative","calm"], boardgames:["share","focus"]
  };
  const quizQuestions = [
    {id:"activity",title:"무엇을 할 때 더 즐거운가요?",answers:[["make","손으로 직접 만들어 보기"],["creative","생각이나 아이디어를 표현하기"]]},
    {id:"pace",title:"쉬는 시간에는 어떤 분위기가 좋아요?",answers:[["calm","조용하고 차분하게"],["active","몸을 움직이며 활기차게"]]},
    {id:"company",title:"취미를 누구와 즐기고 싶나요?",answers:[["share","친구나 가족과 함께"],["focus","혼자 천천히 집중"]]},
    {id:"place",title:"더 끌리는 장소는 어디인가요?",answers:[["explore","밖에서 새로운 풍경을 보며"],["care","집이나 익숙한 공간에서"]]},
    {id:"goal",title:"작은 성취 중 무엇이 좋나요?",answers:[["make","작은 결과물을 완성하기"],["creative","나만의 기록이나 표현 남기기"]]}
  ];
  const mbtiSelect = $("#mbti-select");
  for (const a of "IE") for (const b of "SN") for (const c of "TF") for (const d of "JP") {
    const type = `${a}${b}${c}${d}`; mbtiSelect.add(new Option(type, type));
  }
  $("#quiz-questions").innerHTML = quizQuestions.map((question, index) => `<fieldset class="quiz-question"><legend><span>${index + 1}</span>${question.title}</legend><div class="quiz-options">${question.answers.map(([trait, label], choice) => `<label><input type="radio" name="${question.id}" value="${trait}" required /><span>${label}</span></label>`).join("")}</div></fieldset>`).join("");
  function showRecommendations(ids, title, note) {
    const found = ids.map((id) => hobbies.find((hobby) => hobby.id === id)).filter(Boolean);
    $("#recommendation").innerHTML = `<div class="recommendation-heading"><h3>${title}</h3><p>${note}</p></div><div class="recommendation-list">${found.map((hobby) => `<a class="recommendation-card" href="#hobby/${hobby.id}"><span class="recommendation-icon ${hobby.color}" aria-hidden="true">${hobby.icon}</span><span><b>${hobby.name}</b><small>${hobby.tagline}</small></span><span aria-hidden="true">↗</span></a>`).join("")}</div><button class="recommendation-reset" type="button" id="recommendation-reset">다른 방식으로 찾아보기</button>`;
    $("#recommendation").hidden = false;
    $("#recommendation-reset").addEventListener("click", () => { $("#recommendation").hidden = true; $("#hobby-finder").scrollIntoView({block:"center",behavior:"smooth"}); });
  }
  $("#mbti-tab").addEventListener("click", () => selectFinderTab("mbti"));
  $("#quiz-tab").addEventListener("click", () => selectFinderTab("quiz"));
  function selectFinderTab(which) {
    for (const name of ["mbti","quiz"]) { const selected = name === which; $(`#${name}-tab`).classList.toggle("active", selected); $(`#${name}-tab`).setAttribute("aria-selected", String(selected)); $(`#${name}-panel`).hidden = !selected; }
    $("#recommendation").hidden = true;
  }
  $("#mbti-submit").addEventListener("click", () => {
    const type = mbtiSelect.value; if (!type) { mbtiSelect.focus(); showToast("MBTI 유형을 먼저 선택해 주세요."); return; }
    showRecommendations(mbtiIdeas[type], `${type} 추천 취미`, "유형만으로 취향을 알 수는 없어요. 아래 제안은 가볍게 둘러보는 출발점으로 봐주세요.");
  });
  $("#hobby-quiz").addEventListener("submit", (event) => {
    event.preventDefault(); const form = new FormData(event.currentTarget); const scores = {};
    for (const value of form.values()) scores[value] = (scores[value] || 0) + 1;
    const ranked = hobbies.map((hobby) => ({hobby,score:(hobbyTraits[hobby.id] || []).reduce((sum, trait) => sum + (scores[trait] || 0), 0)})).sort((a,b) => b.score-a.score);
    showRecommendations(ranked.slice(0,3).map((item) => item.hobby.id), "내 취향과 닮은 취미", "선택한 답과 취미의 활동 특징을 간단히 맞춰본 제안이에요. 마음에 드는 것부터 살펴보세요.");
  });

  $("#search-input").addEventListener("input", (event) => { state.query = event.target.value.trim(); renderCards(); });
  $("#category-filters").addEventListener("click", (event) => { const button = event.target.closest("[data-category]"); if (!button) return; state.category = button.dataset.category; renderCards(); });
  $("#favorites-toggle").addEventListener("click", () => { state.favoritesOnly = !state.favoritesOnly; renderCards(); });
  $("#reset-search").addEventListener("click", () => { state.query = ""; state.category = "전체"; state.favoritesOnly = false; $("#search-input").value = ""; renderCards(); $("#search-input").focus(); });
  document.addEventListener("click", (event) => { const favorite = event.target.closest("[data-favorite]"); if (favorite) { event.preventDefault(); toggleFavorite(favorite.dataset.favorite); } });
  window.addEventListener("hashchange", route);
  document.addEventListener("keydown", (event) => { if (event.key === "/" && !listPage.hidden && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) { event.preventDefault(); $("#search-input").focus(); } });
  renderCards(); route();
})();
