const MenuModal = (() => {
  const element = document.querySelector(".app > .menu-modal");

  function open() {
    element.classList.toggle("hidden", false);
  }

  function close() {
    element.classList.toggle("hidden", true);
  }

  return { open, close };
})();
