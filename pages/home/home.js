const HomePage = (() => {
  const postsGrid = document.querySelector(".posts-grid");

  async function init() {
    await Firebase.loadUsers(renderUsers);
    await Firebase.loadPosts(null, onPostsLoaded);
    
    await checkUrl();

    updateUI();
  }

  async function checkUrl() {
    const postId = urlParams.get("post_id");

    if (postId) {
      const post = await getPost(postId);
      if (!post) return;

      await Firebase.countPostShare(post.id);

      await PostModal.open(post.authorId, post.id, true);
    }

    // 2. Immediately reset address bar back to base URL without reloading
    window.history.replaceState({}, "", window.location.pathname);
  }

  function onPostsLoaded(posts) {
    currentPosts = posts;
    renderPosts();
  }

  function renderPosts(posts) {
    posts = posts || currentPosts;
    postsGrid.innerHTML =
      posts
        .map((post) => `<my-post-card post-id="${post.id}"></my-post-card>`)
        .join("") || `<div class="message">No characters</div>`;
  }

  function updateUI() {}

  async function renderUsers(users) {
    users = users.filter((user) => user.id !== currentUser?.id);
    const itemList = document.querySelector(".people-widget .item-list");

    let usersHTML = "";
    for (const user of users) {
      const isFollowed = currentUser
        ? await Firebase.isUserFollowed(currentUser.id, user.id)
        : false;

      usersHTML += `
      <div class="item">
        <button class="close-btn btn-icon">
          <i class="bi bi-x-lg"></i>
        </button>
        <div class="avatar-container" onclick="goToProfilePage('${user.id}')">
          <my-avatar name="${user.name}" src="${
        user.avatar || ""
      }"></my-avatar>
        </div>
        <div class="name">${escapeHTML(user.name)}</div>
        <button class="button action-btn" onclick="followUser('${user.id}')">${
        !isFollowed ? "Follow" : "Unfollow"
      }</button>
      </div>
    `;
    }

    itemList.innerHTML =
      usersHTML || `<div class="message">No Users found</div>`;
  }

  return { init, updateUI };
})();

currentPage = HomePage;
