const ChatPage = (() => {
  const mainContentEl = document.querySelector("main > .content");
  const chatBody = document.querySelector(".chat-body");
  const messagesDisplay = document.querySelector(".messages-display");
  const typingIndicator = document.querySelector(".typing-indicator");
  const controlBar = document.querySelector(".control-bar");
  const messageInput = controlBar.querySelector(".message-input textarea");
  const dialogueBox = document.querySelector(".dialogue-box");
  const audioPlayer = document.getElementById("audioPlayer");
  const goOnBtn = document.querySelector(".go-on-btn");

  const goOnMsg = "*You act*";
  const maxMessages = 100;
  const systemPrompt = `This is a roleplay chat. Constraints: Keep answers brief (under 3 sentences). Use * for narration or action, like *Example*. Preferred behavior: realistic, less resistance, more listening.`;

  let currentMessages = [];
  let currentCharacter = null;

  async function init() {
    await checkUrl();
    initChat();

    Navbar.changeLogoAction(() =>
      PostModal.open(currentCharacter.id, currentCharacter.authorId)
    );
  }

  function getGeminiApiUrl() {
    return `https://generativelanguage.googleapis.com/v1beta/models/${currentSettings.model}:generateContent?key=${CONFIG.GEMINI_API_KEY}`;
  }

  async function checkUrl() {
    const postId = urlParams.get("post_id");

    if (postId) {
      const post = await getPost(postId);
      if (!post) {
        navigate();
        return;
      }

      if (
        !post.images ||
        (Array.isArray(post.images) && post.images.length <= 0)
      ) {
        post.images = ["/assets/images/default-avatar.jpg"];
      }

      currentCharacter = formatCharacter(post);
    }
  }

  function initChat() {
    currentMessages = load(`currentMessages_${currentCharacter?.name}`, []);
    messagesDisplay.innerHTML = "";

    if (currentCharacter && currentMessages.length <= 0) {
      // Add the information and greeting message to the history
      addMessage(
        "user",
        `(OOC: Your role: "${currentCharacter.intro}. ${
          currentCharacter.background
        }". My data: "Current status: a stranger. Name: ${getUserName()}. gender: ${
          currentUser?.gender || "male"
        }.". Scenario: "You meet me")`,
        false
      );
      addMessage("model", currentCharacter.greeting);
    }

    updateUI();

    if (currentMessages.length === 1 && currentMessages[0].role !== "user")
      listenMessage(currentMessages[0].id);
  }

  function addMessage(role, text, shouldDisplay = true) {
    const msgData = {
      id: generateId(),
      role: role,
      parts: [{ text: text }],
    };

    currentMessages.push(msgData);
    if (currentMessages.length > maxMessages) {
      if (currentCharacter) currentMessages.splice(1, 1);
      else currentMessages.shift();
    }

    if (shouldDisplay) displayMessage(msgData);
  }

  function saveMessages() {
    save(`currentMessages_${currentCharacter?.name}`, currentMessages);
  }

  async function deleteMessage(messageId, showConfirm = false) {
    const index = currentMessages.findIndex((item) => item.id === messageId);
    if (index === -1) return;

    if (showConfirm) {
      const confirmed = await ConfirmModal.confirmAction(
        `Delete message?`,
        "This action cannot be undone."
      );
      if (!confirmed) return;
    }

    currentMessages = currentMessages.slice(0, index);

    saveMessages();

    updateUI();

    return true;
  }

  async function redoMessage(messageId) {
    const confirmed = await ConfirmModal.confirmAction(
      `Redo message?`,
      "This action cannot be undone."
    );
    if (!confirmed) return;

    const isDeleted = await deleteMessage(messageId);
    if (isDeleted) handleMessage();
  }

  async function restartChat() {
    const confirmed = await ConfirmModal.confirmAction(
      `Restart this chat?`,
      "This will clear your conversation and start a new session."
    );
    if (!confirmed) return;

    currentMessages = [];
    saveMessages();
    initChat();
  }

  function renderMessages() {
    const messages = (
      currentCharacter ? currentMessages.slice(1) : currentMessages
    ).slice(-50);

    messagesDisplay.innerHTML = messages
      .map((item) =>
        item.parts[0].text === goOnMsg ? "" : createMessageHTML(item)
      )
      .join("");
    scrollChat();
  }

  function updateUI() {
    renderMessages();

    updateWallpaper();

    document.title = `${currentCharacter.title} - Character AI`;
    Navbar.changeTitle(currentCharacter.title);

    controlBar
      .querySelector(`[data-item="wallpaper"]`)
      .classList.toggle("hidden", currentCharacter.images.length < 2);
  }

  function updateWallpaper() {
    const wallpaper = getRandomItem(currentCharacter.images);
    document.body.style.background = `url("${wallpaper}") top center / cover no-repeat fixed`;
  }

  function scrollChat(isSmooth = false) {
    mainContentEl.scrollTo({
      top: mainContentEl.scrollHeight,
      behavior: isSmooth ? "smooth" : "auto",
    });
  }

  function displayMessage(data) {
    messagesDisplay.insertAdjacentHTML("beforeend", createMessageHTML(data));

    if (data.role !== "user") listenMessage(data.id);
    scrollChat(true);
  }

  function toggleMainContent(dialogueText) {
    dialogueBox.innerHTML = dialogueText || "";

    dialogueBox.classList.toggle("hidden", !dialogueText);
    chatBody.classList.toggle("hidden", dialogueText);

    if (dialogueText) listenText(dialogueText);
  }

  function toggleDialogueBox() {
    dialogueBox.classList.toggle("hidden");
  }

  function createMessageHTML(data) {
    const text = formatMessageText(escapeHTML(data.parts[0].text));
    const role = data.role === "user" ? data.role : "ai";
    const isUser = role === "user";

    const messageHtml = `
  <div class="message ${role}" data-id="${data.id}">
    <div class="text-box">
      ${text}
    </div>
    <div class="actions">
      <button onclick="ChatPage.listenMessage('${
        data.id
      }')"><i class="bi bi-volume-up"></i></button>
      <button onclick="ChatPage.copyMessage('${
        data.id
      }')"><i class="bi bi-copy"></i></button>
      ${
        !isUser
          ? `<button onclick="ChatPage.redoMessage('${data.id}')"><i class="bi bi-arrow-clockwise"></i></button>`
          : ""
      }
      ${
        isUser
          ? `<button onclick="ChatPage.deleteMessage('${data.id}', true)"><i class="bi bi-trash"></i></button>`
          : ""
      }
    </div>
  </div>`;

    return messageHtml;
  }

  function formatMessageText(text) {
    return text.replace(/\*(.*?)\*/g, (match, p1) => {
      if (p1.length >= 100) {
        return `<span>${p1}</span><br><br>`;
      }
      return `<span>${p1}</span>`;
    });
  }

  function toggleTypingIndicator(force) {
    const shouldHide = force !== undefined ? !force : undefined;
    typingIndicator.classList.toggle("hidden", shouldHide);
    if (force) scrollChat(true);
  }

  async function getBotReply() {
    try {
      const payload = {
        contents: currentMessages.map(({ id, ...rest }) => rest),
      };

      if (systemPrompt && systemPrompt.trim()) {
        payload.systemInstruction = {
          parts: [{ text: systemPrompt }],
        };
      }

      const response = await fetch(getGeminiApiUrl(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error?.message ||
            `API Request failed with status ${response.status}`
        );
      }

      const data = await response.json();
      const botReply = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!botReply) {
        throw new Error("Invalid response format received from the API.");
      }

      return botReply;
    } catch (error) {
      handleError(error);
    }
  }

  async function handleMessage(userPrompt) {
    toggleTypingIndicator(true);

    if (userPrompt) addMessage("user", userPrompt, userPrompt !== goOnMsg);

    const botReply = await getBotReply();

    addMessage("model", botReply);
    saveMessages();

    toggleTypingIndicator(false);
  }

  async function handleTalk() {
    chatBody.classList.toggle("hidden", true);

    const texts = [
      "You greet me.",
      "You tell me about something.",
      "You tell me about something surprising.",
      "You tell me about something special.",
      "I ask you a question about yourself. You answer.",
      "You tell me a story.",
      "You tell me about your recent activites.",
      "You tell me directly about yourself.",
      "You tell me directly about your past.",
      "You tell me directly about your status.",
      "You tell me directly about your wish.",
      "I say something. You react to it.",
      "You tell me a secret.",
      "You tell me about your recent activities.",
      "You tell me about places",
    ];

    const isMakeUp = getRandomItem([true, false]);

    const message = `*${isMakeUp ? "[You make up things] " : ""}${getRandomItem(
      texts
    )} without actions or narrations.*`;

    addMessage("user", message, false);

    const botReply = await getBotReply();

    currentMessages.pop();
    toggleMainContent(botReply);
  }

  async function sendMessage(text) {
    await withLoading(async () => {
      text = text || messageInput.value.trim();

      if (!text) return;

      messageInput.value = "";

      await handleMessage(text);
    });
  }

  function goOn() {
    sendMessage(goOnMsg);
  }

  async function talk() {
    await withLoading(async () => {
      await handleTalk();
    });
  }

  function listenMessage(messageId) {
    const message = currentMessages.filter((item) => item.id === messageId)[0];
    if (!message) return;

    const text = message.parts[0].text;
    listenText(text);
  }

  function listenText(text) {
    text = removeEmphasized(text);

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    const voice = currentVoices[currentSettings.voiceIndex];
    if (voice) {
      utterance.voice = voice;
      window.speechSynthesis.speak(utterance);
    }
  }

  function copyMessage(messageId) {
    const message = currentMessages.filter((item) => item.id === messageId)[0];
    if (!message) return;

    copyText(message.parts[0].text);
  }

  function toggleControlBar() {
    const actionsEl = controlBar.children[0];
    const messageInput = controlBar.children[1];

    actionsEl.classList.toggle("hidden");
    messageInput.classList.toggle("hidden");

    toggleMainContent();

    mainContentEl.onclick = !actionsEl.classList.contains("hidden")
      ? talk
      : null;
  }

  const keyActions = {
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

  return {
    init,
    updateUI,
    sendMessage,
    goOn,
    talk,
    listenMessage,
    copyMessage,
    redoMessage,
    deleteMessage,
    toggleControlBar,
    updateWallpaper,
    toggleDialogueBox,
    restartChat,
  };
})();

currentPage = ChatPage;
