const PostEditorModal = (() => {
  const element = document.querySelector(".post-editor-modal");
  const titleEl = element.querySelector(".modal-title");
  const form = element.querySelector("form");
  const imageInput = element.querySelector(".image-input input");
  const imagePreview = element.querySelector(".image-input .preview");

  imageInput.onchange = () => updateImagePreview();

  let currentPost = null;

  function open(postId) {
    clear();
    if (postId) {
      currentPost = getPost(postId);
      titleEl.textContent = `Edit post`;
      fillForm(form, currentPost);
      updateImagePreview();
    } else {
      titleEl.textContent = `Create character`;
    }
    element.classList.toggle("hidden", false);
  }

  function close() {
    clear();
    element.classList.toggle("hidden", true);
  }

  async function handleSubmit() {
    await withLoading(async () => {
      const formData = new FormData(form);
      const post = Object.fromEntries(formData.entries());

      const images = formData
        .getAll("images")
        .filter((file) => file.name !== "");
      post.images = images.length > 0 ? images : null;

      if (!hasTruthyValue(post)) {
        Toast.show("Character cannot be empty.");
        loading(false);
        return;
      }

      let data = { ...(currentPost ? { currentPost } : {}), ...post };
      data = removeFalsy(data);

      await Firebase.setPost(data);

      close();

      console.log("result data", data);
    });
  }

  function clear() {
    currentPost = null;
    form.reset();
  }

  function clearImage() {
    if (currentPost?.imageUrl) currentPost.imageUrl = null;
    imageInput.value = "";
    updateImagePreview();
  }

  function updateImagePreview() {
    const file = imageInput.files[0];
    const imageUrl = currentPost?.imageUrl;
    const img = imagePreview.querySelector("img");

    if (file) {
      img.src = URL.createObjectURL(file);
    } else if (imageUrl) {
      img.src = getFreshUrl(imageUrl);
    }
    imagePreview.classList.toggle("hidden", !(file || imageUrl));
  }

  return { open, close, handleSubmit, clearImage };
})();
