// لا حاجة لتعديل هذا الملف — كل المحتوى في data.js
(function () {
  const S = SITE;
  const P = S.profile;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Wrap English phrases so they display correctly inside Arabic text
  const bidi = (s) => esc(s).replace(/[A-Za-z][A-Za-z0-9 ,.'?!&;-]*[A-Za-z0-9?!.]|[A-Za-z]/g,
    (m) => `<bdi dir="ltr">${m}</bdi>`);
  // ---------- GoatCounter analytics ----------
  if (S.goatcounter) {
    const gc = document.createElement("script");
    gc.async = true;
    gc.src = "https://gc.zgo.at/count.js";
    gc.dataset.goatcounter = "https://" + S.goatcounter + ".goatcounter.com/count";
    document.head.appendChild(gc);
  }
  // Count an event (lecture opened, video played) if GoatCounter is loaded
  const track = (path, title) => {
    try {
      if (window.goatcounter && window.goatcounter.count)
        window.goatcounter.count({ path: path, title: title, event: true });
    } catch (e) {}
  };

  let activeCourse = "all";
  let query = "";

  // ---------- Profile ----------
  document.title = P.name + " | " + P.title;
  $("brandName").textContent = P.name;
  $("name").textContent = P.name;
  $("title").textContent = P.title;
  $("university").textContent = P.university;
  $("bio").textContent = P.bio;
  const photo = $("photo");
  photo.alt = P.name;
  photo.src = P.photo;
  photo.onerror = () => {
    // صورة بديلة بالحرف الأول إذا لم توجد صورة
    const letter = (P.name.replace(/^[^\s]*\.\s*/, "").trim()[0]) || "؟";
    photo.src = "data:image/svg+xml;utf8," + encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#1e7a67'/><text x='50' y='62' font-size='44' text-anchor='middle' fill='white' font-family='sans-serif'>${letter}</text></svg>`);
    photo.onerror = null;
  };

  const links = [];
  if (P.youtubeChannel) links.push({ label: "قناة اليوتيوب", url: P.youtubeChannel });
  (P.links || []).forEach((l) => links.push(l));
  $("heroLinks").innerHTML = links
    .map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("");

  // ---------- Announcements ----------
  if (S.announcements && S.announcements.length) {
    $("announcements").hidden = false;
    $("announceList").innerHTML = S.announcements
      .map((a) => `<li>${esc(a.text)}<time>${esc(a.date)}</time></li>`).join("");
  }

  // ---------- Course chips ----------
  const courseName = (id) => (S.courses.find((c) => c.id === id) || { name: id }).name;
  const chips = [{ id: "all", name: "كل المواد" }].concat(S.courses);
  $("courseChips").innerHTML = chips
    .map((c) => `<button class="chip${c.id === "all" ? " active" : ""}" data-id="${esc(c.id)}">${bidi(c.name)}</button>`).join("");
  $("courseChips").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    activeCourse = b.dataset.id;
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === b));
    render();
  });
  $("search").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); render(); });

  const matches = (item) =>
    (activeCourse === "all" || item.course === activeCourse) &&
    (!query || (item.title + " " + (item.note || "") + " " + courseName(item.course)).toLowerCase().includes(query));

  // ---------- YouTube ----------
  function ytId(url) {
    if (!url) return "";
    const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(url) ? url : "");
  }
  function ytList(url) {
    const m = (url || "").match(/[?&]list=([A-Za-z0-9_-]+)/);
    return m ? m[1] : "";
  }

  // Subscribe button next to the videos heading
  if (P.youtubeChannel) {
    const h = document.querySelector("#videos .section-title");
    h.insertAdjacentHTML("afterend",
      `<a class="subscribe" href="${esc(P.youtubeChannel)}?sub_confirmation=1" target="_blank" rel="noopener">▶ اشترك في القناة على يوتيوب</a>`);
  }

  // ---------- Render ----------
  function render() {
    // Lectures grouped by course
    const lecHtml = S.courses
      .filter((c) => activeCourse === "all" || c.id === activeCourse)
      .map((c) => {
        const items = S.lectures.filter((l) => l.course === c.id && matches(l));
        if (!items.length) return "";
        return `<div class="course-block">
          <div class="course-head"><h3>${bidi(c.name)}</h3><span>${esc(c.stage || "")}</span></div>
          ${items.map((l) => `
            <div class="lecture">
              <div>
                <h4>${bidi(l.title)}</h4>
                <div class="meta">${[l.date, l.note].filter(Boolean).map(bidi).join(" · ")}</div>
              </div>
              <a class="btn" href="${esc(l.file)}" target="_blank" rel="noopener" data-track="lecture: ${esc(l.file.split("/").pop())}" data-title="${esc(l.title)}">📄 فتح المحاضرة</a>
            </div>`).join("")}
        </div>`;
      }).join("");
    $("lectureList").innerHTML = lecHtml || `<p class="empty">لا توجد محاضرات مطابقة.</p>`;

    // Videos
    const vids = S.videos.filter(matches);
    $("videoGrid").innerHTML = vids.length ? vids.map((v) => {
      const id = ytId(v.youtube);
      const list = ytList(v.youtube);
      // Playlist without a specific video: no thumbnail available, show a styled card
      const embed = list
        ? `videoseries?list=${list}` + (id ? `&v=${id}` : "")
        : id;
      const img = id
        ? `<img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy">`
        : `<span class="playlist-cover"><b>${bidi(v.title)}</b><small>▤ قائمة تشغيل${v.count ? " · " + esc(v.count) + " فيديو" : ""}</small></span>`;
      return `<div class="video">
        <button class="thumb${id ? "" : " is-list"}" data-embed="${esc(embed)}" aria-label="تشغيل ${esc(v.title)}">
          ${img}
        </button>
        <div class="video-body">
          <h4>${bidi(v.title)}</h4>
          <span class="tag">${bidi(courseName(v.course))}</span><span class="meta">${esc(v.date || "")}</span>
          ${list ? `<a class="meta yt-open" href="https://www.youtube.com/playlist?list=${esc(list)}" target="_blank" rel="noopener">فتح على يوتيوب ↗</a>` : ""}
        </div>
      </div>`;
    }).join("") : `<p class="empty">لا توجد فيديوهات مطابقة.</p>`;
  }

  // Count lecture opens
  $("lectureList").addEventListener("click", (e) => {
    const a = e.target.closest("a[data-track]");
    if (a) track(a.dataset.track, a.dataset.title);
  });

  // Click thumbnail -> play video inside the page
  $("videoGrid").addEventListener("click", (e) => {
    const t = e.target.closest(".thumb");
    if (!t || t.classList.contains("playing")) return;
    t.classList.add("playing");
    const card = t.closest(".video");
    const vt = card ? card.querySelector("h4").textContent : "";
    track("video: " + vt, vt);
    const src = t.dataset.embed;
    const sep = src.includes("?") ? "&" : "?";
    t.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${src}${sep}autoplay=1&rel=0"
      allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
  });

  // ---------- Contact ----------
  const contact = [
    P.email && { k: "البريد الإلكتروني", v: `<a href="mailto:${esc(P.email)}">${esc(P.email)}</a>` },
    P.office && { k: "المكتب", v: `<span>${esc(P.office)}</span>` },
    P.officeHours && { k: "الساعات المكتبية", v: `<span>${esc(P.officeHours)}</span>` }
  ].filter(Boolean);
  $("contactGrid").innerHTML = contact
    .map((c) => `<div class="contact-item"><b>${c.k}</b>${c.v}</div>`).join("");

  $("footer").textContent = "© " + new Date().getFullYear() + " " + P.name + " — " + P.university;

  render();
})();
