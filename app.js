(() => {
  const C = window.CLINIC;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Личное демо по ссылке: ?n=Название&p=телефон&a=адрес&w=whatsapp(996...)
  const Q = new URLSearchParams(location.search);
  // короткий вариант: ?d=base64url(JSON {n,p,a,w})
  try {
    const d = Q.get("d");
    if (d) {
      const bytes = Uint8Array.from(atob(d.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
      const o = JSON.parse(new TextDecoder().decode(bytes));
      ["n", "p", "a", "w"].forEach((k) => { if (o[k]) Q.set(k, String(o[k])); });
    }
  } catch (e) { /* битая ссылка — показываем обычное демо */ }
  const PERSONAL = Q.get("n");
  if (PERSONAL) {
    C.name = PERSONAL.slice(0, 60);
    if (Q.get("p")) C.phone = Q.get("p").slice(0, 30);
    if (Q.get("a")) { C.address = Q.get("a").slice(0, 120); C.mapQuery = /бишкек/i.test(C.address) ? C.address : "Бишкек, " + C.address; }
    if (/^\d{10,15}$/.test(Q.get("w") || "")) C.whatsapp = Q.get("w");
  }
  const money = (s) => s.price === 0 ? "Бесплатно" : (s.from ? "от " : "") + s.price.toLocaleString("ru-RU") + " " + C.currency;

  document.title = C.name + " — " + C.tagline;
  const L = C.labels || {};
  $$("[data-label]").forEach((el) => { if (L[el.dataset.label]) el.textContent = L[el.dataset.label]; });
  $$("[data-name]").forEach((el) => (el.textContent = C.name));
  $("[data-hero-title]").textContent = C.heroTitle;
  $("[data-hero-text]").textContent = C.heroText;
  $("[data-address]").textContent = C.address;
  $("[data-hours]").textContent = C.hours;
  const ph = $("[data-phone]");
  ph.textContent = C.phone;
  ph.href = "tel:" + C.phone.replace(/[^\d+]/g, "");
  $("[data-map]").src = "https://www.google.com/maps?q=" + encodeURIComponent(C.mapQuery) + "&output=embed";

  $("[data-facts]").innerHTML = C.facts.map((f) => `<div class="fact"><b>${esc(f.num)}</b><span>${esc(f.text)}</span></div>`).join("");

  $("[data-services]").innerHTML = C.services.map((s) => `
    <article class="service">
      <div><h3>${esc(s.name)}</h3><p>${esc(s.note)}</p></div>
      <div class="price">${money(s)}</div>
    </article>`).join("");

  const initials = (n) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2);
  $("[data-doctors]").innerHTML = C.doctors.map((d, i) => `
    <article class="doctor">
      <div class="avatar a${i % 3}" aria-hidden="true">${esc(initials(d.name))}</div>
      <h3>${esc(d.name)}</h3>
      <p>${esc(d.role)}</p>
      <span class="years">Опыт ${d.years} лет</span>
    </article>`).join("");

  $("[data-reviews]").innerHTML = C.reviews.map((r) => `
    <figure class="review"><blockquote>«${esc(r.text)}»</blockquote><figcaption>${esc(r.name)}</figcaption></figure>`).join("");

  // --- запись ---
  const sel = $("[data-book-service]");
  sel.innerHTML = C.services.map((s) => `<option value="${s.id}">${esc(s.name)} — ${money(s)}</option>`).join("");
  const daysBox = $("[data-days]");
  const timesBox = $("[data-times]");
  const wd = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  let day = null, time = null;

  const days = [];
  for (let i = 0; days.length < 7 && i < 14; i++) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i);
    if (!C.daysOff.includes(d.getDay())) days.push(d);
  }
  daysBox.innerHTML = days.map((d, i) => `<button type="button" class="chip" data-i="${i}"><small>${i === 0 && d.toDateString() === new Date().toDateString() ? "Сегодня" : wd[d.getDay()]}</small>${d.getDate()}</button>`).join("");

  function renderTimes() {
    if (!day) { timesBox.innerHTML = `<p class="hint">Сначала выберите день</p>`; return; }
    const now = new Date();
    const out = [];
    for (let m = C.open * 60; m + C.slotMinutes <= C.close * 60; m += C.slotMinutes) {
      const t = new Date(day); t.setMinutes(m);
      if (t > new Date(now.getTime() + 60 * 60000)) out.push(String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
    }
    timesBox.innerHTML = out.length ? out.map((t) => `<button type="button" class="chip${t === time ? " on" : ""}" data-t="${t}">${t}</button>`).join("") : `<p class="hint">На этот день мест нет — выберите другой</p>`;
  }
  daysBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]"); if (!b) return;
    day = days[+b.dataset.i]; time = null;
    daysBox.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === b));
    renderTimes();
  });
  timesBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-t]"); if (!b) return;
    time = b.dataset.t;
    timesBox.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === b));
  });
  renderTimes();

  if (PERSONAL) $(".foot").innerHTML = `${esc(PERSONAL)} · демо-пример сайта, цены и тексты условные · <a href="https://knifell.github.io/ilyaz-web-portfolio/">сделано в портфолио</a>`;

  $("[data-book]").addEventListener("submit", (e) => {
    e.preventDefault();
    const note = $("[data-book-note]");
    const name = e.target.name.value.trim();
    if (!day || !time) { note.textContent = "Выберите день и время."; return; }
    const s = C.services.find((x) => x.id === sel.value);
    const msg = `Здравствуйте! Хочу записаться в «${C.name}».\nУслуга: ${s.name}\nДень: ${day.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}\nВремя: ${time}\nИмя: ${name}`;
    if (!C.whatsapp) { note.textContent = "Это демо: в настоящем сайте сейчас откроется WhatsApp клиники с готовым сообщением."; return; }
    window.open("https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  });
})();
