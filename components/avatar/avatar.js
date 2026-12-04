class MyAvatar extends HTMLElement {
  constructor() {
    super();
    this.initialized = false;
  }

  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    // Load HTML
    const html = await fetch("/components/avatar/avatar.html").then((r) =>
      r.text()
    );
    this.innerHTML = html;

    this.element = this.firstElementChild;
    this.image = this.querySelector(".image");
    this.fallback = this.querySelector(".fallback");

    this.update();
  }

  update() {
    const name = this.getAttribute("name") || "";
    const src = this.getAttribute("src");
    const size = this.getAttribute("size") || 40;

    this.fallback.textContent = name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .slice(0, 2)
      .join("");

    if (src) {
      this.image.src = src;

      this.image.onload = () => {
        this.element.classList.add("has-image");
      };
    } else {
      this.element.classList.remove("has-image");
      this.image.removeAttribute("src");
    }

    this.element.style.width = `${size}px`;
    this.element.style.fontSize = `${size * 0.38}px`;
  }

  static get observedAttributes() {
    return ["name", "src", "status", "size"];
  }

  attributeChangedCallback() {
    if (this.element) this.update();
  }
}

customElements.define("my-avatar", MyAvatar);
