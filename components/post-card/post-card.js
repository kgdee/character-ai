const PostCard = (() => {
  function createHTML(post) {
    post = formatCharacter(post);
    const isOwner = post.authorId === currentUser?.id;
    const authorName = post.authorName;
    const timeString = formatTime(post.timestamp);
    const title = escapeHTML(post.title);
    const intro = escapeHTML(post.intro);
    const images = post.images?.map((item) => getFreshUrl(item));
    const imageUrl =
      images?.length > 0 ? images[0] : "/assets/images/default-avatar.jpg";

    return `
      <div class="post-card" onclick="navigate('chat', 'post_id=${post.id}')">
        <img src="${images[0]}" class="image">
      
        <div class="info">
          <div class="title">${title}</div>
          <div class="intro">${intro}</div>
        </div>

        <div class="actions">
          <button onclick="PostCard.reactPost('${post.id}', 'like')">
            <i class="bi bi-hand-thumbs-up"></i>
            <span>${post.reactions?.like || 0}</span>
          </button>
          <button onclick="PostCard.reactPost('${post.id}', 'dislike')">
            <i class="bi bi-hand-thumbs-down"></i>
            <span>${post.reactions?.dislike || 0}</span>
          </button>
          <button onclick="PostModal.open('${post.authorId}', '${post.id}')">
            <i class="bi bi-chat"></i>
            <span>${post.commentCount || 0}</span>
          </button>
          <button onclick="PostCard.sharePost('${post.id}')">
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
          }" onclick="PostCard.deletePost('${post.id}')">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>
    `;
  }

  async function reactPost(postId, type) {
    await withLoading(async () => {
      await Firebase.reactPost(postId, type);
    });
  }

  async function sharePost(postId) {
    const postLink = `${window.location.origin}${window.location.pathname}?post_id=${postId}`;
    await copyText(postLink);
    Toast.show("Share link copied successfully!");
  }

  async function deletePost(postId) {
    if (isLoading) return;
    const confirmed = await ConfirmModal.confirmAction(
      `Delete post?`,
      "This action cannot be undone."
    );
    if (!confirmed) return;
    loading(true);

    await Firebase.deletePost(postId);
    loading(false);
  }

  return { createHTML, reactPost, sharePost, deletePost };
})();
