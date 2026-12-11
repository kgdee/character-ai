const urlParams = new URLSearchParams(window.location.search);
let isLoading = false;
let currentPage = null;
let isPageInitialized = false;
let currentAuthUser = null;
let currentUser = null;
let currentPosts = [];
let currentSettings = load("currentSettings", {
  model: "gemini-3.5-flash-lite",
  voiceIndex: 0,
  privateAccount: false,
  notifications: true,
  dataSaver: false,
  darkTheme: true,
});
let currentVoices = [];

document.addEventListener("DOMContentLoaded", async () => {
  applyTheme();

  loading(true);

  await ComponentsHandler.loadTemplates();
  await ComponentsHandler.loadResources();

  await Firebase.init(onAuthStateChanged);
  Supabase.init();

  updateUI();
});

async function onAuthStateChanged(user) {
  currentAuthUser = user;
  console.log("currentAuthUser", currentAuthUser);

  if (currentAuthUser) await Firebase.syncCurrentUser();
  else currentUser = null;

  const isPassed = protectPage();
  if (!isPassed) return;

  if (currentPage) {
    if (!isPageInitialized) {
      await currentPage.init?.();
      isPageInitialized = true;
    }

    currentPage.updateUI?.();
  }
  updateUI();

  if (currentUser) await Firebase.loadCurrentUser();

  loading(false);
}

function notify(message) {
  console.log(message);
  Toast?.show(message);
}

function getUserName(user) {
  user = user || currentUser;
  return user?.name || "Traveler";
}

function navigate(name, params = "") {
  if (!name) {
    window.location.href = "/";
    return;
  }
  const targetPath = `/pages/${name}/${name}.html`;
  window.location.href = `${targetPath}${params ? `?${params}` : ""}`;
}

function protectPage() {
  const currentPath = window.location.pathname;
  const publicPages = ["home", "chat", "profile"];
  const isPublicPage = publicPages.some((item) =>
    window.location.pathname.includes(`pages/${item}/${item}.html`)
  );

  // If the user is logged in, do nothing—let them stay anywhere.
  // If they are NOT logged in and NOT on a public page, redirect to login.
  if (!currentAuthUser && !isPublicPage) {
    goToAuthHub();
    return false;
  }
  return true;
}

function goToAuthHub() {
  window.location.href = `http://kgdee-auth-hub.netlify.app/pages/login/login.html?redirect=${encodeURIComponent(
    window.location.href
  )}`;
}

function loading(state = true) {
  isLoading = state;

  if (typeof LoadingOverlay !== "undefined") LoadingOverlay.toggle(state);
}

async function withLoading(action) {
  if (isLoading) return;

  try {
    loading(true);

    return await action();
  } catch (error) {
    handleError(error);
  } finally {
    loading(false);
  }
}

function updateUI() {
  applyTheme();

  const userName = getUserName();
  const avatarUrl = currentUser?.avatar || "";

  const avatarEls = document.querySelectorAll(".self-avatar");
  avatarEls?.forEach((el) => {
    el.name = userName;
    el.src = avatarUrl;
  });

  const usernameEls = document.querySelectorAll(".self-username");
  usernameEls?.forEach((el) => (el.textContent = userName));

  updateSettingsUI();

  if (typeof MenuModal !== "undefined") MenuModal.updateUI();
}

function updateSettingsUI() {
  const settingEls = document.querySelectorAll(`[data-setting-id]`);
  settingEls.forEach((el) => {
    const settingId = el.dataset.settingId;
    const setting = currentSettings[settingId];

    if (typeof setting === "boolean") {
      const checkbox = el.querySelector("input");
      if (checkbox) checkbox.checked = setting;
    } else {
      const select = el.querySelector("select");
      if (select) {
        if (settingId === "voiceIndex") updateVoiceSelect(select);

        select.value = setting;
      }
    }

    const descEl = el.querySelector(".desc");
    if (descEl) descEl.textContent = setting ? "Enabled" : "Disabled";
  });

  applyTheme();
}

function applyTheme() {
  document.body.classList.toggle("dark-theme", currentSettings.darkTheme);
}

function setSetting(id, value) {
  currentSettings[id] = value;
  save("currentSettings", currentSettings);
  updateUI();
}

function toggleSetting(id, force) {
  currentSettings[id] = force !== undefined ? force : !currentSettings[id];
  save("currentSettings", currentSettings);
  updateUI();
}

function setVoices() {
  currentVoices = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.startsWith("en"));
}

function updateVoiceSelect(el) {
  setVoices();

  el.innerHTML = `<option value="0">None</option>`;
  el.innerHTML += currentVoices
    .map(
      (voice, i) => `
    <option value="${i + 1}">
      ${voice.name} (${voice.lang})${voice.default ? " — Default" : ""}
    </option>
  `
    )
    .join("");

  el.value = currentSettings.voiceIndex;
}

if (window.speechSynthesis.onvoiceschanged !== undefined) {
  window.speechSynthesis.onvoiceschanged = () => {
    setVoices();
    updateUI();
  };
}

function generateUserName(userId) {
  return `${getRandomItem(USERNAMES)}_${userId.slice(0, 4)}`;
}

function goToProfilePage(userId) {
  userId = userId || currentUser?.id;

  if (userId) navigate("profile", `user_id=${userId}`);
  else goToAuthHub();
}

async function getPost(postId) {
  const post =
    currentPosts.filter((post) => post.id === postId)[0] ||
    (await Firebase.getPost(postId));
  return structuredClone(post);
}

function validateUser() {
  if (!currentUser) {
    Toast.show("Please log in to continue.");
    return false;
  }

  return true;
}

async function logout() {
  const isUserValid = validateUser();
  if (!isUserValid) return;

  await withLoading(async () => {
    await Firebase.logout();
    navigate();
  });
}

async function followUser(userId) {
  const isUserValid = validateUser();
  if (!isUserValid) return;

  await withLoading(async () => {
    await Firebase.followUser(currentUser.id, userId);
  });
}

async function deleteAccount() {
  const isUserValid = validateUser();
  if (!isUserValid) return;

  const confirmed = await ConfirmModal.confirmAction(
    `Delete account?`,
    "This action cannot be undone."
  );
  if (!confirmed) return;

  await withLoading(async () => {
    await Firebase.deleteUser(currentUser.id);
  });
}

function formatCharacter(character) {
  // Deep clone to avoid mutating the original object
  const formattedChar = JSON.parse(JSON.stringify(character));
  const characterName = formattedChar.title;

  // Helper function to replace placeables in strings
  const replacePlaceholders = (str) => {
    if (typeof str !== "string") return str;
    return str
      .replaceAll("{char}", characterName)
      .replaceAll("{user}", getUserName());
  };

  // Iterate over all keys in the object
  for (const key in formattedChar) {
    if (typeof formattedChar[key] === "string") {
      formattedChar[key] = replacePlaceholders(formattedChar[key]);
    }
  }

  return formattedChar;
}

const debugActions = [
  () => {
    if (typeof currentAuthUser !== "undefined")
      console.log("currentAuthUser", currentAuthUser);
    if (typeof currentUser !== "undefined")
      console.log("currentUser", currentUser);
    if (typeof targetUser !== "undefined")
      console.log("targetUser", targetUser);
    if (typeof currentPosts !== "undefined")
      console.log("currentPosts", currentPosts);
  },
];

function debug() {
  debugActions.forEach((action) => action());
}

const keyActions = {
  Space: debug,
  KeyF: toggleFullscreen,
};

document.addEventListener("keydown", (event) => {
  const action = keyActions[event.code];
  const isFocus = document.activeElement.matches("input, textarea");

  if (action && !isFocus) {
    event.preventDefault();
    action();
  }
});
