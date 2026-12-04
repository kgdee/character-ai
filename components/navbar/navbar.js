const Navbar = (() => {
  const element = document.querySelector(".navbar");
  
  function changeLogoAction(action) {
    const logo = element.querySelector(".logo")
    logo.onclick = action
  }

  function changeTitle(title) {
    const titleEl = element.querySelector(".logo span");
    titleEl.textContent = title || "Ch. Chat";
  }

  return { changeLogoAction, changeTitle };
})();
