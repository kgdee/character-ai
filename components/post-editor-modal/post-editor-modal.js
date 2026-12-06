const PostEditorModal = (() => {
  const element = document.querySelector(".post-editor-modal");
  const titleEl = element.querySelector(".modal-title");
  const form = element.querySelector("form");

  const imagesInput = element.querySelector(".images-input input");
  const imagePreview = element.querySelector(".images-input .preview");
  const titleInput = element.querySelector(".title-input input");
  const genderInput = element.querySelector(".gender-input");
  const introInput = element.querySelector(".intro-input textarea");
  const greetingInput = element.querySelector(".greeting-input textarea");
  const backgroundInput = element.querySelector(".background-input textarea");
  const visibilityInput = element.querySelector(".visibility-input");

  imagesInput.onchange = () => updateImagePreview();

  let currentPost = null;

  async function open(postId) {
    const isUserValid = validateUser();
    if (!isUserValid) return;

    clear();
    if (postId) {
      currentPost = await getPost(postId);
      titleEl.textContent = `Edit character`;
      fill();
    } else {
      titleEl.textContent = `Create character`;
    }
    element.classList.toggle("hidden", false);
  }

  function close() {
    clear();
    element.classList.toggle("hidden", true);
  }

  async function handleSubmit(event) {
    if (event) {
      event.preventDefault();
    } else {
      form.requestSubmit();
      return;
    }

    const areFieldsValid = validateRequiredFields(form, [
      "images",
      "title",
      "gender",
      "intro",
      "greeting",
      "visibility",
    ]);

    if (!areFieldsValid) return;

    await withLoading(async () => {
      const newPost = createPost();
      if (newPost.images.length <= 0) delete newPost.images;

      const post = currentPost || {};
      let data = { ...post, ...newPost };

      await Firebase.setPost(data);

      close();
    });
  }

  function fill() {
    titleInput.value = currentPost.title;
    genderInput.value = currentPost.gender;
    introInput.value = currentPost.intro;
    greetingInput.value = currentPost.greeting;
    backgroundInput.value = currentPost.background;
    imagePreview.src = currentPost.images[0];
    visibilityInput.value = currentPost.visibility;

    updateImagePreview();
  }

  function clear() {
    currentPost = null;

    form.reset();
    genderInput.value = "female";
    visibilityInput.value = "";

    updateImagePreview();
  }

  function clearImage() {
    if (currentPost?.images) currentPost.images = null;
    imagesInput.value = "";
    updateImagePreview();
  }

  function updateImagePreview() {
    const file = imagesInput.files[0];
    const imageUrl = currentPost?.images[0];
    const img = imagePreview.querySelector("img");

    if (file) {
      img.src = URL.createObjectURL(file);
    } else if (imageUrl) {
      img.src = getFreshUrl(imageUrl);
    } else {
      img.src = "/assets/images/default-avatar.jpg";
    }
  }

  function createPost() {
    return {
      title: titleInput.value,
      gender: genderInput.value,
      intro: introInput.value,
      greeting: greetingInput.value,
      background: backgroundInput.value,
      images: Array.from(imagesInput.files),
      visibility: visibilityInput.value,
    };
  }

  return { open, close, handleSubmit, clearImage };
})();
