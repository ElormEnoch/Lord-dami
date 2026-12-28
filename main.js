const { links, prices, signupEndpoint } = window.SITE;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Links */
const toast = $(".toast");
let toastTimer;
function notify(text) {
  toast.textContent = text;
  toast.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("on"), 3500);
}
$$("[data-link]").forEach((a) => {
  const url = links[a.dataset.link];
  if (url) {
    a.href = url;
    if (url.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
    return;
  }
  a.setAttribute("role", "button");
  a.tabIndex = 0;
  const soon = () => notify(`${a.dataset.label}: coming soon.`);
  a.addEventListener("click", soon);
  a.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); soon(); }
  });
});

/* Video: YouTube loads only after a visitor presses play */
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mini = $(".mini");
const players = new Map();
let api;
function loadApi() {
  return (api ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { api = undefined; s.remove(); reject(new Error("YouTube unavailable")); };
    document.head.append(s);
  }));
}
function setMini(playing) {
  mini.setAttribute("aria-label", playing ? "Pause One Life" : "Play One Life");
  $("i", mini).textContent = playing ? "❚❚" : "▶";
}
async function play(fig) {
  const known = players.get(fig);
  if (known) { known.playVideo?.(); return; }
  players.set(fig, {});
  try {
    const YT = await loadApi();
    const slot = document.createElement("div");
    $(".stage", fig).append(slot);
    const player = new YT.Player(slot, {
      host: "https://www.youtube-nocookie.com",
      videoId: fig.dataset.video,
      playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: (e) => { e.target.getIframe().title = `${fig.dataset.title} by Lord Dami`; e.target.playVideo(); },
        onStateChange: ({ data }) => {
          const playing = data === YT.PlayerState.PLAYING;
          if (playing) players.forEach((p) => p !== player && p.pauseVideo?.());
          if (fig === main) setMini(playing);
        },
      },
    });
    players.set(fig, player);
    fig.classList.add("live");
  } catch {
    players.delete(fig);
    window.open(`https://www.youtube.com/watch?v=${fig.dataset.video}`, "_blank", "noopener");
  }
}
const main = $(".video");
$$(".video").forEach((fig) => $(".play", fig).addEventListener("click", () => play(fig)));
mini.addEventListener("click", () => {
  const p = players.get(main);
  if (p?.getPlayerState?.() === 1) { p.pauseVideo(); return; }
  main.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  play(main);
});

/* Currency */
function showPrices(currency) {
  $$("[data-price]").forEach((el) => {
    el.textContent = new Intl.NumberFormat("en-GB", { style: "currency", currency, currencyDisplay: "narrowSymbol" })
      .format(prices[el.dataset.price][currency]);
  });
}
const tabs = $$(".currency button");
tabs.forEach((b) => b.addEventListener("click", () => {
  tabs.forEach((t) => t.setAttribute("aria-pressed", t === b));
  showPrices(b.textContent);
}));
showPrices("GBP");

/* Sign-up */
const form = $(".signup form");
const msg = $(".msg");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = form.email;
  const ok = input.value.trim() && input.checkValidity();
  input.setAttribute("aria-invalid", !ok);
  if (!ok) { msg.textContent = "Enter a valid email address."; input.focus(); return; }
  if (!signupEndpoint) { msg.textContent = "Preview only: sign-ups open soon, so your email wasn’t saved."; return; }
  const button = $("button", form);
  button.disabled = true;
  try {
    const res = await fetch(signupEndpoint, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    msg.textContent = "You’re in. Welcome to the inner circle.";
  } catch {
    msg.textContent = "That didn’t go through. Please try again.";
  } finally {
    button.disabled = false;
  }
});
