const pageLoader = document.getElementById("page-loader");

function hideLoader() {
  if (!pageLoader) {
    document.body.classList.add("loaded");
    return;
  }

  document.body.classList.add("loaded");
  pageLoader.classList.add("is-hidden");
  window.setTimeout(() => {
    pageLoader.remove();
  }, 700);
}

window.addEventListener("load", () => {
  window.setTimeout(hideLoader, 350);
});
