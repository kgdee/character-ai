const Components = (() => {
  async function loadTemplate(id) {
    const element = document.querySelector(`[data-component-id="${id}"]`);
    const htmlText = await fetchText(`/components/${id}/${id}.html`);
    const newElement = createElement(htmlText);
    element.replaceWith(newElement);
    return newElement;
  }

  function loadResources(id) {
    const basePath = `/components/${id}/${id}`;

    return new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = `${basePath}.css`;

      const js = document.createElement("script");
      js.src = `${basePath}.js`;

      js.onload = () => resolve();
      js.onerror = () => reject(new Error(`Failed to load component: ${id}`));

      document.head.appendChild(css);
      document.head.appendChild(js);
    });
  }

  async function loadSingletons() {
    const els = Array.from(document.querySelectorAll("[data-component-id]"));
    const ids = els.map((el) => el.getAttribute("data-component-id"));

    for (const id of ids) {
      await loadTemplate(id);
      await loadResources(id);
    }
  }

  return { loadSingletons };
})();
