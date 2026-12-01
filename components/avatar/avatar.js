const Avatar = (() => {
  function getImageUrl(data) {
    data = data || currentUser;
    const imageUrl = data.photoUrl || data.avatarUrl;
    if (imageUrl) return imageUrl;
  }

  function getFirstLetter(data) {
    data = data || currentUser;
    const userName = data?.name || data?.displayName || data?.email || data?.authorName || "Anonymous User";
    const letter = escapeHTML(userName.charAt(0).toUpperCase());

    return letter;
  }

  function createInner(data) {
    data = data || currentUser;
    const imageUrl = data ? getImageUrl(data) : "/assets/images/default-avatar.jpg";
    const letter = getFirstLetter(data);

    return imageUrl ? `<img src="${imageUrl}">` : `<div>${letter}</div>`;
  }

  function createHTML(data) {
    data = data || currentUser;
    return `<div class="avatar">${createInner(data)}</div>`;
  }

  return { getImageUrl, getFirstLetter, createInner, createHTML };
})();
