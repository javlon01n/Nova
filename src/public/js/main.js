console.log("Basic frontend javascript file");

(function () {
  var STORAGE_KEY = "nova-admin-theme";
  var saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch (e) {}
  // applied synchronously while main.js still blocks <head>, so the page
  // never paints a white flash before switching to the saved theme
  if (saved === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("themeToggleBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (isDark) {
        document.documentElement.removeAttribute("data-theme");
        try { localStorage.setItem(STORAGE_KEY, "light"); } catch (e) {}
      } else {
        document.documentElement.setAttribute("data-theme", "dark");
        try { localStorage.setItem(STORAGE_KEY, "dark"); } catch (e) {}
      }
    });
  });
})();
