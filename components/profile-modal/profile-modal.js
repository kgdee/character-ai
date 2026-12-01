const ProfileModal = (() => {
  const element = document.querySelector(".profile-modal");
  const avatarInput = element.querySelector(".avatar-input input");
  const avatarPreview = element.querySelector(".avatar-preview img");
  const nameInput = element.querySelector(".name-input input");
  const bioInput = element.querySelector(".bio-input textarea");

  async function updateUser() {
    await withLoading(async () => {
      const data = {
        name: nameInput.value,
        avatarFile: avatarInput.files[0],
        bio: bioInput.value,
      };

      await Firebase.setUser(currentUser.id, data);

      close();
    });
  }

  async function open() {
    await withLoading(async () => {
      const user = (await Firebase.getUser(currentUser.id)) || currentUser;

      avatarPreview.src =
        Avatar.getImageUrl(user) || "/assets/images/default-avatar.jpg";
      nameInput.value = user?.name || "";
      bioInput.value = user?.bio || "";

      element.classList.toggle("hidden", false);
    });
  }

  function close() {
    clear();
    element.classList.toggle("hidden", true);
  }

  function clear() {
    avatarInput.value = "";
    nameInput.value = "";
    bioInput.value = "";
  }

  function generateName() {
    const names = USERNAMES.filter((name) => name !== nameInput.value);
    nameInput.value = getRandomItem(names);
  }

  async function updateAvatarPreview() {
    avatarPreview.src = URL.createObjectURL(avatarInput.files[0]);
  }

  return { updateUser, open, close, generateName, updateAvatarPreview };
})();
