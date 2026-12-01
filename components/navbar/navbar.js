const Navbar = (() => {
  const element = document.querySelector(".navbar");
  const titleEl = element.querySelector(".logo span");

  function changeTitle(title) {
    titleEl.textContent = title || "Ch. Chat";
  }

  return { changeTitle };
})();
