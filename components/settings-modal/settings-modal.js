const SettingsModal = (() => {
  const element = document.querySelector(".settings-modal");

  function open() {
    element.classList.toggle("hidden", false);
  }

  function close() {
    element.classList.toggle("hidden", true);
  }

  return { open, close };
})();
