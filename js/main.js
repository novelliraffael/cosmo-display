/* ============================================================
   COSMO DISPLAY — shared behaviours
   loader · header · overlay menu · page transitions ·
   reveal on scroll · parallax · case & news viewer ·
   filters · contact form validation
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Loader ---------- */
  var loader = document.querySelector(".loader");
  function hideLoader() {
    if (!loader) return;
    loader.classList.add("is-done");
    setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 700);
  }
  if (loader) {
    // Full intro only once per session; quick fade afterwards.
    var seen = false;
    try { seen = sessionStorage.getItem("cosmo-loaded") === "1"; } catch (e) {}
    var delay = seen || reduceMotion ? 120 : 900;
    window.addEventListener("load", function () { setTimeout(hideLoader, delay); });
    // Safety: never trap the user behind the loader.
    setTimeout(hideLoader, 3200);
    try { sessionStorage.setItem("cosmo-loaded", "1"); } catch (e) {}
  }

  /* ---------- Header state ---------- */
  var header = document.querySelector("[data-header]");
  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle("is-solid", window.scrollY > 24);
  }
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* ---------- Overlay menu ---------- */
  var menuBtn = document.querySelector("[data-menu-open]");
  var overlay = document.getElementById("menu-overlay");
  var lastFocus = null;

  function openMenu() {
    if (!overlay) return;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { overlay.classList.add("is-open"); });
    });
    document.body.classList.add("menu-open", "no-scroll");
    menuBtn.setAttribute("aria-expanded", "true");
    var first = overlay.querySelector("a, button");
    if (first) first.focus({ preventScroll: true });
  }
  function closeMenu() {
    if (!overlay || overlay.hidden) return;
    overlay.classList.remove("is-open");
    document.body.classList.remove("menu-open", "no-scroll");
    menuBtn.setAttribute("aria-expanded", "false");
    setTimeout(function () { overlay.hidden = true; }, 500);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  if (menuBtn && overlay) {
    menuBtn.addEventListener("click", function () {
      if (overlay.hidden) openMenu(); else closeMenu();
    });
    overlay.addEventListener("click", function (e) {
      // close on explicit close controls or clicks on empty overlay space
      if (e.target.closest("[data-menu-close]") || e.target === overlay || e.target.classList.contains("menu-grid")) closeMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeMenu(); closeViewer(); }
      // basic focus trap inside overlay
      if (e.key === "Tab" && !overlay.hidden) {
        var focusables = overlay.querySelectorAll("a[href], button:not([disabled])");
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Page transitions (fade out on internal nav) ---------- */
  function isInternal(a) {
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return false;
    var href = a.getAttribute("href") || "";
    if (!href || href.charAt(0) === "#") return false;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return false; }
    if (url.protocol !== "http:" && url.protocol !== "https:" && url.protocol !== "file:") return false;
    if (url.host !== location.host) return false;
    return true;
  }
  document.addEventListener("click", function (e) {
    if (reduceMotion) return;
    // never hijack modified clicks (new tab/window) or non-primary buttons
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest("a");
    if (!a || !isInternal(a)) return;
    var url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.hash) return; // same-page anchor
    e.preventDefault();
    closeMenu();
    document.body.classList.add("page-leave");
    setTimeout(function () { location.href = a.href; }, 300);
  });
  // restore state when navigating back (bfcache)
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) document.body.classList.remove("page-leave");
  });

  /* ---------- Reveal on scroll ---------- */
  var revealables = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Light parallax on [data-parallax] media ---------- */
  var pxEls = [].slice.call(document.querySelectorAll("[data-parallax] img"));
  if (pxEls.length && !reduceMotion) {
    var ticking = false;
    function parallax() {
      pxEls.forEach(function (img) {
        var host = img.closest("[data-parallax]");
        var r = host.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; // -0.5..0.5
        var depth = parseFloat(host.getAttribute("data-parallax")) || 24;
        img.style.transform = "translateY(" + (p * -depth).toFixed(1) + "px)";
      });
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { requestAnimationFrame(parallax); ticking = true; }
    }, { passive: true });
    parallax();
  }

  /* ---------- Case / News viewer overlay ---------- */
  var viewer = document.getElementById("viewer");
  var viewerPanel = viewer ? viewer.querySelector(".viewer-panel") : null;

  function openViewer(html) {
    if (!viewer) return;
    viewerPanel.innerHTML = html;
    viewer.hidden = false;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { viewer.classList.add("is-open"); });
    });
    document.body.classList.add("no-scroll");
    viewer.scrollTop = 0;
    var closeBtn = viewer.querySelector(".viewer-close");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function closeViewer() {
    if (!viewer || viewer.hidden || !viewer.classList.contains("is-open")) return;
    viewer.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    setTimeout(function () { viewer.hidden = true; viewerPanel.innerHTML = ""; }, 450);
    if (history.state && history.state.cosmoViewer) history.back();
    else if (location.hash) history.replaceState(null, "", location.pathname);
  }
  if (viewer) {
    viewer.addEventListener("click", function (e) {
      if (e.target === viewer || e.target.closest("[data-viewer-close]")) closeViewer();
    });
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function buildCaseHTML(art) {
    var name = art.getAttribute("data-name");
    var sector = art.getAttribute("data-sector");
    var body = art.querySelector("template");
    var gallery = (art.getAttribute("data-gallery") || "").split(/\s*,\s*/).filter(Boolean);
    var alts = (art.getAttribute("data-alts") || "").split("|");
    var imgs = gallery.map(function (src, i) {
      return '<figure class="media-cover"><img src="' + esc(src) + '" alt="' + esc(alts[i] || name) + '" loading="lazy"></figure>';
    }).join("");
    return (
      '<button class="viewer-close" data-viewer-close><span>Close</span><span class="x" aria-hidden="true">&times;</span></button>' +
      '<div class="viewer-head">' +
      '<span class="card-sector">' + esc(sector) + "</span>" +
      '<h2 class="h-sec">' + esc(name) + "</h2>" +
      "</div>" +
      '<div class="viewer-body">' +
      (body ? '<div class="lead">' + body.innerHTML + "</div>" : "") +
      '<div class="viewer-gallery">' + imgs + "</div>" +
      '<a class="btn btn--ghost" href="contact.html"><span>Start a similar project</span><span class="arr" aria-hidden="true">&rarr;</span></a>' +
      "</div>"
    );
  }
  function buildNewsHTML(art) {
    var title = art.getAttribute("data-title");
    var date = art.getAttribute("data-date");
    var body = art.querySelector("template");
    return (
      '<button class="viewer-close" data-viewer-close><span>Close</span><span class="x" aria-hidden="true">&times;</span></button>' +
      '<div class="viewer-head">' +
      '<span class="card-sector">' + esc(date) + "</span>" +
      '<h2 class="h-sec" style="max-width:20ch">' + esc(title) + "</h2>" +
      "</div>" +
      '<div class="viewer-article">' + (body ? body.innerHTML : "") + "</div>"
    );
  }

  function bindOpeners(selector, builder) {
    document.querySelectorAll(selector).forEach(function (art) {
      art.addEventListener("click", function (e) {
        var trigger = e.target.closest("a, button");
        if (trigger && !trigger.hasAttribute("data-open")) return; // let real links pass
        e.preventDefault();
        openViewer(builder(art));
        var id = art.id;
        if (id) history.pushState({ cosmoViewer: true }, "", "#" + id);
      });
    });
  }
  bindOpeners("[data-case]", buildCaseHTML);
  bindOpeners("[data-news]", buildNewsHTML);
  window.addEventListener("popstate", function () {
    if (viewer && !viewer.hidden) {
      viewer.classList.remove("is-open");
      document.body.classList.remove("no-scroll");
      setTimeout(function () { viewer.hidden = true; viewerPanel.innerHTML = ""; }, 450);
    }
  });
  // deep link: open case/news matching URL hash (guarded — hash may not be a valid id)
  if (location.hash) {
    var target = null;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (err) { target = null; }
    if (target && target.hasAttribute("data-case")) openViewer(buildCaseHTML(target));
    if (target && target.hasAttribute("data-news")) openViewer(buildNewsHTML(target));
  }

  /* ---------- Filters (case page) ---------- */
  var filterWrap = document.querySelector("[data-filters]");
  if (filterWrap) {
    filterWrap.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      filterWrap.querySelectorAll("button").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      var f = btn.getAttribute("data-filter");
      document.querySelectorAll("[data-case]").forEach(function (card) {
        var tags = (card.getAttribute("data-tags") || "").split(/\s+/);
        card.classList.toggle("is-hidden", f !== "all" && tags.indexOf(f) === -1);
      });
    });
  }

  /* ---------- Contact form ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    function setError(field, on) {
      field.closest(".field").classList.toggle("has-error", on);
      return !on;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var content = form.elements.content;
      var email = form.elements.email;
      var tel = form.elements.tel;
      var ok = true;
      ok = setError(content, !content.value.trim()) && ok;
      ok = setError(email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) && ok;
      ok = setError(tel, !/^[+\d][\d\s().-]{4,}$/.test(tel.value.trim())) && ok;
      status.classList.remove("is-ok", "is-err");
      if (!ok) {
        status.textContent = "Please fill in the required fields correctly before submitting.";
        status.classList.add("is-err");
        return;
      }
      // No backend on this static site: hand off to the visitor's e-mail app,
      // addressed to the addresses published on the current Cosmo site.
      var body = "Content:\n" + content.value.trim() + "\n\nE-mail: " + email.value.trim() + "\nTel: " + tel.value.trim();
      var mailto = "mailto:Jeff@cosmodisplay.com?subject=" +
        encodeURIComponent("Website enquiry — Cosmo Display") +
        "&body=" + encodeURIComponent(body);
      status.innerHTML = "Thank you — your message is ready. Your e-mail app has been opened to deliver it to <strong>Jeff@cosmodisplay.com</strong>. We will come back to you shortly.";
      status.classList.add("is-ok");
      form.reset();
      window.location.href = mailto;
    });
    ["content", "email", "tel"].forEach(function (n) {
      if (form.elements[n]) form.elements[n].addEventListener("input", function () {
        this.closest(".field").classList.remove("has-error");
      });
    });
  }
})();
