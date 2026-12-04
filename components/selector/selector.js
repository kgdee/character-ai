class MySelector extends HTMLElement {
  constructor() {
    super();
    this.initialized = false;
  }

  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    // Load HTML
    const html = await fetch("/components/selector/selector.html").then((r) =>
      r.text()
    );
    this.innerHTML = html;

    this.element = this.firstElementChild;
    this.titleEl = this.querySelector(".title");
    this.itemsEl = this.querySelector(".items");

    this.update();
  }

  update() {
    const name = this.getAttribute("name") || "Selector";
    const items = this.getAttribute("items")?.split(" ") || [];

    this.titleEl.textContent = this.capitalize(name);

    this.itemsEl.innerHTML = items
      .map(
        (item, i) => `
        <label class="item">
            <input type="radio" name="${name}" value="${item}"${
          i === 0 ? " checked" : ""
        } />
          ${this.capitalize(item)}
        </label>    
    `
      )
      .join("");
  }

  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  static get observedAttributes() {
    return ["name", "items"];
  }

  attributeChangedCallback() {
    if (this.element) this.update();
  }
}

customElements.define("my-selector", MySelector);
