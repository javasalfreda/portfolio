/* Portfolio Javas Alfreda: shared behaviour for every page. */
(function () {
  "use strict";

  // Footer year
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Header border once the page scrolls
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Mobile navigation
  var toggle = document.querySelector(".nav-toggle");
  var navLinks = document.getElementById("nav-links");
  if (toggle && navLinks) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.querySelector(".nav-toggle-label").textContent = open ? "Close" : "Menu";
      navLinks.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    navLinks.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navLinks.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
  }

  // Tabs (projects, other activities). Each panel id doubles as a URL hash.
  var tabLists = document.querySelectorAll("[role='tablist']");
  var tabsByPanel = {};
  function activateTab(tab, updateHash) {
    var list = tab.closest("[role='tablist']");
    list.querySelectorAll("[role='tab']").forEach(function (t) {
      var selected = t === tab;
      t.setAttribute("aria-selected", String(selected));
      t.tabIndex = selected ? 0 : -1;
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !selected;
    });
    if (updateHash && history.replaceState) {
      history.replaceState(null, "", "#" + tab.getAttribute("aria-controls"));
    }
  }
  tabLists.forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll("[role='tab']"));
    tabs.forEach(function (tab, i) {
      tabsByPanel[tab.getAttribute("aria-controls")] = tab;
      tab.addEventListener("click", function () { activateTab(tab, true); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); next.focus(); activateTab(next, true); }
      });
    });
  });

  // Filters for card grids
  document.querySelectorAll("[data-filter-for]").forEach(function (group) {
    var grid = document.getElementById(group.getAttribute("data-filter-for"));
    if (!grid) return;
    var status = document.getElementById(group.getAttribute("data-filter-for") + "-status");
    var buttons = group.querySelectorAll(".filter");
    var noun = group.getAttribute("data-noun") || "items";
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var value = btn.getAttribute("data-filter");
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        var shown = 0;
        Array.prototype.forEach.call(grid.children, function (item) {
          var tags = (item.getAttribute("data-tags") || "").split(" ");
          var match = value === "all" || tags.indexOf(value) !== -1;
          item.hidden = !match;
          if (match) shown += 1;
        });
        if (status) {
          status.textContent = value === "all" ? "" : "Showing " + shown + " " + noun + " in " + btn.textContent.trim() + ".";
        }
      });
    });
  });

  // Dialog helpers
  function openDialog(dialog) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }
  function closeDialog(dialog) {
    if (typeof dialog.close === "function") dialog.close();
    else { dialog.removeAttribute("open"); dialog.dispatchEvent(new Event("close")); }
  }
  document.querySelectorAll("dialog").forEach(function (dialog) {
    // Click on the backdrop closes the dialog
    dialog.addEventListener("click", function (e) { if (e.target === dialog) closeDialog(dialog); });
    dialog.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () { closeDialog(dialog); });
    });
  });

  // Project detail dialog. Old deep links like projects.html#detail-project12 keep working.
  var projectDialog = document.getElementById("project-dialog");
  var lastTrigger = null;
  var hashBeforeDetail = "";
  function showProject(id, push) {
    var source = document.getElementById(id);
    if (!projectDialog || !source) return false;
    var body = projectDialog.querySelector(".dialog-body");
    body.innerHTML = source.innerHTML;
    var heading = body.querySelector("h2");
    if (heading) { heading.id = "project-dialog-title"; projectDialog.setAttribute("aria-labelledby", "project-dialog-title"); }
    if (!projectDialog.open) openDialog(projectDialog);
    body.scrollTop = 0;
    if (push && history.pushState) {
      hashBeforeDetail = location.hash.indexOf("#detail-") === 0 ? "" : location.hash;
      history.pushState({ detail: id }, "", "#" + id);
    }
    return true;
  }
  if (projectDialog) {
    document.querySelectorAll("[data-project]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        lastTrigger = btn;
        showProject(btn.getAttribute("data-project"), true);
      });
    });
    projectDialog.addEventListener("close", function () {
      if (location.hash.indexOf("#detail-") === 0 && history.replaceState) {
        history.replaceState(null, "", location.pathname + location.search + (hashBeforeDetail || "#work-projects"));
      }
      if (lastTrigger) { lastTrigger.focus(); lastTrigger = null; }
    });
  }

  // Lightbox for photos and screenshots
  var lightbox = document.getElementById("lightbox");
  if (lightbox) {
    var lbImg = lightbox.querySelector("img");
    var lbCaption = lightbox.querySelector(".lightbox-caption");
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest("[data-lightbox]");
      if (!trigger) return;
      var img = trigger.querySelector("img");
      var src = trigger.getAttribute("data-lightbox") || (img && img.currentSrc) || (img && img.src);
      if (!src) return;
      e.preventDefault();
      var caption = trigger.getAttribute("data-caption") || (img ? img.alt : "");
      lbImg.src = src;
      lbImg.alt = caption;
      lbCaption.textContent = caption;
      openDialog(lightbox);
    });
    lightbox.addEventListener("close", function () { lbImg.removeAttribute("src"); });
  }

  // Apply the URL hash: a tab panel or a project detail
  function applyHash(e) {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    if (tabsByPanel[id]) {
      activateTab(tabsByPanel[id], false);
      if (!e) {
        // On page load the browser jumps to the panel and hides the tabs; keep them in view.
        window.addEventListener("load", function () {
          var list = tabsByPanel[id].closest("[role='tablist']");
          var top = list.getBoundingClientRect().top + window.scrollY;
          if (top < window.innerHeight * 0.6) window.scrollTo(0, 0);
          else list.scrollIntoView({ block: "start" });
        });
      }
      return;
    }
    if (id.indexOf("detail-") === 0 && projectDialog) {
      var workTab = tabsByPanel["work-projects"];
      if (workTab) activateTab(workTab, false);
      hashBeforeDetail = "#work-projects";
      showProject(id, false);
    }
  }
  applyHash();
  window.addEventListener("hashchange", applyHash);
  window.addEventListener("popstate", function () {
    if (projectDialog && projectDialog.open && location.hash.indexOf("#detail-") !== 0) {
      lastTrigger = null;
      closeDialog(projectDialog);
    }
  });

  // About page: highlight the section in view in the side navigation
  var tocLinks = document.querySelectorAll(".toc a[href^='#']");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          tocLinks.forEach(function (a) { a.classList.remove("is-active"); });
          var link = byId[entry.target.id];
          if (link) link.classList.add("is-active");
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }
})();
