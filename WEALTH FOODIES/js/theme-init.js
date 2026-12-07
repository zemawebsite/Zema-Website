/* Runs synchronously in <head> (classic script) so the correct theme is applied
   before first paint — prevents a light→dark flash. */
(function () {
  try {
    var isAdmin = window.location.pathname.indexOf("/admin/") !== -1 || window.location.pathname.indexOf("admin") !== -1;
    var saved = localStorage.getItem(isAdmin ? "foodies_admin_theme" : "foodies_theme");
    var theme = saved || (isAdmin ? "dark" : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "dark");
  }

  // Preloader safety timeout: guarantees the loader clears even if a network request fails
  window.addEventListener("DOMContentLoaded", function () {
    setTimeout(function () {
      var loader = document.getElementById("page-loader");
      if (loader && !loader.classList.contains("is-hidden")) {
        loader.classList.add("is-hidden");
        setTimeout(function () {
          if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
        }, 500);
      }
    }, 2200);
  });
})();
