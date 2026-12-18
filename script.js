// UTDR Castellano — interacciones

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("DOMContentLoaded", () => {
  setHeroEyebrowText();
  setupDiscordCard();
  setupNavToggle();
  setupAccordion();
  setupScrollAnimations();
  setupScrollEffects();
});

// Escribe el texto de la máquina de escribir carácter a carácter.
// Antes se animaba el ancho con CSS y el texto no podía partirse en varias
// líneas; ahora reservamos la altura del texto completo y escribimos encima,
// así también funciona bien en pantallas estrechas.
function setHeroEyebrowText() {
  const el = document.getElementById("heroEyebrow");
  if (!el) return;

  const textEl = el.querySelector(".type-text");
  const caret = el.querySelector(".type-caret");
  if (!textEl) return;

  const text = "Faltándole el respeto a la visión de Tobías Zorro";

  if (prefersReducedMotion()) {
    textEl.textContent = text;
    if (caret) caret.remove();
    return;
  }

  const start = () => {
    // Medimos con el texto completo y el cursor ya reservado para que no
    // haya saltos de maquetación mientras se escribe.
    if (caret) caret.style.visibility = "hidden";
    textEl.textContent = text;
    el.style.minHeight = `${Math.ceil(el.getBoundingClientRect().height)}px`;
    textEl.textContent = "";
    if (caret) caret.style.visibility = "";

    let index = 0;
    const typeNext = () => {
      index += 1;
      textEl.textContent = text.slice(0, index);
      if (index < text.length) {
        const char = text[index - 1];
        window.setTimeout(typeNext, char === " " ? 55 : 24);
      }
    };
    window.setTimeout(typeNext, 420);
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start);
  } else {
    start();
  }
}

// Cuenta de personas en línea del servidor mediante la API pública del widget
// de Discord. Si la petición falla (widget desactivado, sin red, etc.) se
// mantiene el texto de respaldo "Activa".
function setupDiscordCard() {
  const status = document.getElementById("discordStatus");
  if (!status || typeof window.fetch !== "function") return;
  const label = status.querySelector(".discord-status-text");
  if (!label) return;

  const controller =
    typeof AbortController === "function" ? new AbortController() : null;
  const timeout = controller
    ? window.setTimeout(() => controller.abort(), 6000)
    : null;

  window
    .fetch(
      "https://discord.com/api/guilds/1570167073311555664/widget.json",
      controller ? { signal: controller.signal } : undefined
    )
    .then((res) => {
      if (!res.ok) throw new Error(`Widget HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      const count = Number(data && data.presence_count);
      if (!Number.isFinite(count) || count < 0) return;
      label.textContent = count === 1 ? "1 en línea" : `${count} en línea`;
    })
    .catch(() => {
      // Sin conexión o widget no disponible: se queda "Activa".
    })
    .finally(() => {
      if (timeout !== null) window.clearTimeout(timeout);
    });
}

function setupNavToggle() {
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("primaryNav");
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  };

  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(!nav.classList.contains("is-open"));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("click", (event) => {
    if (!nav.classList.contains("is-open")) return;
    if (!nav.contains(event.target) && !toggle.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  const desktop = window.matchMedia("(min-width: 981px)");
  const onChange = (event) => {
    if (event.matches) setOpen(false);
  };
  if (desktop.addEventListener) desktop.addEventListener("change", onChange);
  else if (desktop.addListener) desktop.addListener(onChange);
}

function setupAccordion() {
  document.querySelectorAll(".accordion-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const isOpen = trigger.getAttribute("aria-expanded") === "true";
      trigger.setAttribute("aria-expanded", String(!isOpen));
    });
  });
}

function animateCount(el) {
  const target = Number(el.dataset.count);
  if (!Number.isFinite(target) || target <= 0) return;

  const duration = 900;
  const startTime = performance.now();
  const tick = (now) => {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = String(Math.round(target * eased));
    if (progress < 1) window.requestAnimationFrame(tick);
    else el.textContent = String(target);
  };
  window.requestAnimationFrame(tick);
}

// Las tarjetas son visibles por defecto; el observador solo añade movimiento
// cuando entran en pantalla, sin depender de JavaScript para mostrar contenido.
function setupScrollAnimations() {
  if (!("IntersectionObserver" in window) || prefersReducedMotion()) return;

  const targets = Array.from(
    document.querySelectorAll(
      ".news-card, .section-text, .stat-box, .game-card, .role-card, .accordion-item"
    )
  );
  if (!targets.length) return;

  targets.forEach((el) => {
    const parent = el.parentElement;
    if (!parent) return;
    const siblings = Array.from(parent.children).filter((child) =>
      targets.includes(child)
    );
    const index = siblings.indexOf(el);
    if (index > 0) {
      el.style.setProperty("--reveal-delay", `${Math.min(index, 5) * 70}ms`);
    }
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add("has-entered");
        if (el.classList.contains("stat-box")) {
          el.querySelectorAll("[data-count]").forEach(animateCount);
        }
        observer.unobserve(el);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
  );

  document.documentElement.classList.add("reveal-ready");
  targets.forEach((el) => observer.observe(el));
}

// Cabecera al hacer scroll, barra de progreso, enlace activo del menú
// y botón para volver arriba.
function setupScrollEffects() {
  const header = document.getElementById("siteHeader");
  const progress = document.getElementById("scrollProgress");
  const toTop = document.getElementById("toTop");
  const navLinks = Array.from(
    document.querySelectorAll('.primary-nav a[href^="#"]')
  );
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    const ratio = maxScroll > 0 ? Math.min(Math.max(y / maxScroll, 0), 1) : 0;

    if (progress) progress.style.transform = `scaleX(${ratio})`;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (toTop) toTop.classList.toggle("is-visible", y > 560);

    let activeId = sections.length ? sections[0].id : "";
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= 140) activeId = section.id;
    }
    if (maxScroll > 0 && maxScroll - y < 4 && sections.length) {
      activeId = sections[sections.length - 1].id;
    }

    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${activeId}`;
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();

  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    });
  }
}
