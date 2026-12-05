const PostModal = (() => {
  const element = document.querySelector(".post-modal");
  const titleEl = element.querySelector(".modal-title");
  const postCard = element.querySelector("my-post-card");
  const commentsSection = element.querySelector("my-comments-section");

  let currentPost = null;

  async function open(postId) {
    loadingWithOverlay(true);
    Firebase.loadPost(postId, onPostLoaded);
  }

  async function onPostLoaded(post) {
    currentPost = post;

    titleEl.textContent = `${currentPost.authorName}'s post`;

    postCard.setAttribute("post-id", currentPost.id);
    commentsSection.setAttribute("post-id", currentPost.id);

    element.classList.toggle("hidden", false);

    loadingWithOverlay(false);
  }

  function close() {
    element.classList.toggle("hidden", true);
    currentPost = null;
  }

  return { open, close };
})();
