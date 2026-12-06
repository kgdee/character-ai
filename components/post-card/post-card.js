class MyPostCard extends HTMLElement {
  constructor() {
    super();
    this.initialized = false;
  }

  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    // Load HTML
    const html = await fetch("/components/post-card/post-card.html").then((r) =>
      r.text()
    );
    this.innerHTML = html;

    this.element = this.firstElementChild;

    this.update();
  }

  async update() {
    const postId = this.getAttribute("post-id");
    if (!postId) return;

    this.post = await getPost(postId);
    if (!this.post) return;

    this.element.innerHTML = this.createHTML();
  }

  createHTML() {
    const post = formatCharacter(this.post);
    const isOwner = post.authorId === currentUser?.id;
    const authorName = post.authorName;
    const authorRole = post.authorRole;
    const timeString = formatTime(post.timestamp);
    const title = escapeHTML(post.title);
    const intro = escapeHTML(post.intro);
    const images = post.images?.map((item) => getFreshUrl(item));
    const imageUrl =
      images?.length > 0 ? images[0] : "/assets/images/default-avatar.jpg";
    const shouldShowActions = this.hasAttribute("actions");
    const shouldShowCredit = this.hasAttribute("credit");

    return `
      <div class="content">
        <img src="${
          images[0]
        }" class="image" onclick="navigate('chat', 'post_id=${post.id}')">
      
        <div class="info">
          <div class="title">${title}</div>
          <div class="credit ${authorRole || ""} ${
      shouldShowCredit ? "" : "hidden"
    }" onclick="navigate('profile', 'user_id=${
      post.authorId
    }')">By @${authorName}</div>
          <div class="intro">${intro}</div>
        </div>
      </div>

      <div class="actions${shouldShowActions ? "" : " hidden"}">
        <button onclick="this.closest('my-post-card').reactPost('like')">
          <i class="bi bi-hand-thumbs-up"></i>
          <span>${post.reactions?.like || 0}</span>
        </button>
        <button onclick="this.closest('my-post-card').reactPost('dislike')">
          <i class="bi bi-hand-thumbs-down"></i>
          <span>${post.reactions?.dislike || 0}</span>
        </button>
        <button>
          <i class="bi bi-chat"></i>
          <span>${post.commentCount || 0}</span>
        </button>
        <button onclick="this.closest('my-post-card').sharePost()">
          <i class="bi bi-share"></i>
          <span>${post.shareCount || 0}</span>
        </button>
        <button class="${
          !isOwner ? "hidden" : ""
        }" onclick="PostEditorModal.open('${post.id}')">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="${
          !isOwner ? "hidden" : ""
        }" onclick="this.closest('my-post-card').deletePost()">
          <i class="bi bi-trash"></i>
        </button>
      </div>
    `;
  }

  async reactPost(type) {
    const isUserValid = validateUser();
    if (!isUserValid) return;

    await withLoading(async () => {
      const postId = this.post.id;
      await Firebase.reactPost(postId, type);
    });
  }

  async sharePost() {
    const isUserValid = validateUser();
    if (!isUserValid) return;

    const postId = this.post.id;
    const postLink = `${window.location.origin}${window.location.pathname}?post_id=${postId}`;
    await copyText(postLink);
    Toast.show("Share link copied successfully!");
  }

  async deletePost() {
    const confirmed = await ConfirmModal.confirmAction(
      `Delete post?`,
      "This action cannot be undone."
    );
    if (!confirmed) return;

    await withLoading(async () => {
      const postId = this.post.id;
      await Firebase.deletePost(postId);
    });

    navigate("home");
  }

  static get observedAttributes() {
    return ["post-id", "actions"];
  }

  attributeChangedCallback() {
    if (this.element) this.update();
  }
}

customElements.define("my-post-card", MyPostCard);
