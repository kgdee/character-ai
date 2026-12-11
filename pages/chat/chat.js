const ChatPage = (() => {
  const mainContentEl = document.querySelector("main > .content");
  const chatBody = document.querySelector(".chat-body");
  const dialogueBody = document.querySelector(".dialogue-body");
  const messagesDisplay = document.querySelector(".messages-display");
  const typingIndicator = document.querySelector(".typing-indicator");
  const controlBar = document.querySelector(".control-bar");
  const messageInput = controlBar.querySelector(".message-input textarea");
  const dialogueBox = document.querySelector(".dialogue-box");
  const audioPlayer = document.getElementById("audioPlayer");
  const goOnBtn = document.querySelector(".go-on-btn");
  const msgOverlay = document.querySelector(".msg-overlay");

  const goOnMsg = "*You act or say something*";
  const maxMessages = 100;

  let systemPrompt = null;
  let currentMessages = [];
  let currentCharacter = null;

  async function init() {
    const isPassed = await checkUrl();
    if (!isPassed) return;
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
    if (!postId) {
      navigate();
      return false;
    }

    const post = await getPost(postId);
    if (!post) {
      msgOverlay.classList.toggle("hidden", false);
      return false;
    }

    const source = urlParams.get("source");
    if (currentUser && source === "share")
      await Firebase.countPostShare(post.id);

    if (
      !post.images ||
      (Array.isArray(post.images) && post.images.length <= 0)
    ) {
      post.images = ["/assets/images/default-avatar.jpg"];
    }

    currentCharacter = formatCharacter(post);
    return true;
  }

  function initChat() {
    systemPrompt = `This is a roleplay chat. Constraints: Keep answers brief (under 3 sentences). Use * for narration or action, like *Example*. Do not text OOC unless necessary. Your character's background: "${currentCharacter.background}". Additional behavior: less resistance, more listening and more scared to threats but still realistic.`;

    currentMessages = load(`currentMessages_${currentCharacter.id}`, []);
    messagesDisplay.innerHTML = "";

    if (currentMessages.length <= 0) {
      // Add the information and greeting message to the history
      const infoMessage = `(OOC: Your role: "${
        currentCharacter.intro
      }.". My data: "Current status: a stranger. Name: ${getUserName()}. gender: ${
        currentUser?.gender || "male"
      }.". Scenario: "You meet me")`;

      addMessage("user", infoMessage, true);
      addMessage("model", currentCharacter.greeting);
    }

    updateUI();
  }

  function addMessage(role, text, isHidden = false) {
    const msgData = {
      id: generateId(),
      role: role,
      parts: [{ text: text }],
      isHidden: isHidden,
      postId: currentCharacter.id,
      userId: currentUser?.id || null,
      type: "text",
    };

    currentMessages.push(msgData);
    if (currentMessages.length > maxMessages) {
      if (currentCharacter) currentMessages.splice(1, 1);
      else currentMessages.shift();
    }

    if (!isHidden) insertMessageEl(msgData);
  }

  function saveMessages() {
    save(`currentMessages_${currentCharacter.id}`, currentMessages);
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
    if (isDeleted) sendMessage();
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
      .map((item) => createMessageHTML(item))
      .join("");
    scrollChat();
  }

  function updateUI() {
    if (!currentCharacter) return;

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

  function insertMessageEl(data) {
    messagesDisplay.insertAdjacentHTML("beforeend", createMessageHTML(data));

    if (data.role !== "user") listenMessage(data.id);
    scrollChat(true);
  }

  function toggleMainContent() {
    toggleChatBody();
    dialogueBody.classList.toggle("hidden");
  }

  function toggleChatBody() {
    chatBody.classList.toggle("hidden");
    if (!chatBody.classList.contains("hidden")) {
      scrollChat();
    }
  }

  function toggleDialogueBox(text) {
    dialogueBox.classList.toggle("hidden", !text);

    if (text) {
      dialogueBox.innerHTML = formatDialogueText(text);
      listenText(text);
    }
  }

  function createMessageHTML(data) {
    const text = formatMessageText(escapeHTML(data.parts[0].text));
    const role = data.role === "user" ? data.role : "ai";
    const isUser = role === "user";

    const messageHtml = `
  <div class="message ${role} ${data.isHidden ? "hidden" : ""}" data-id="${
      data.id
    }">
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
    // Wraps *text* in <span> tags, adding double breaks if 100+ chars
    return text.replace(/\*(.*?)\*/g, (match, p1) => {
      if (p1.length >= 100) {
        return `<span>${p1}</span><br><br>`;
      }
      return `<span>${p1}</span>`;
    });
  }

  function formatDialogueText(text) {
    // Removes *text*
    return text
      .replace(/\*[^*]*\*/g, "")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }

  function toggleTypingIndicator(force) {
    const shouldHide = force !== undefined ? !force : undefined;
    typingIndicator.classList.toggle("hidden", shouldHide);
    if (force) scrollChat(true);
  }

  async function getBotReply() {
    try {
      const payload = {
        contents: currentMessages.map((message) => ({
          role: message.role,
          parts: message.parts,
        })),
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
      };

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
      Toast.show(error);
      return null;
    }
  }

  async function sendMessage(text) {
    await withLoading(async () => {
      if (!text) {
        text = messageInput.value.trim();
        messageInput.value = "";

        if (!text) return;
      }

      toggleTypingIndicator(true);

      addMessage("user", text, text === goOnMsg);

      const botReply = await getBotReply();
      if (!botReply) {
        currentMessages.pop();
        return;
      }

      addMessage("model", botReply);
      saveMessages();

      toggleTypingIndicator(false);
    });
  }

  async function talk() {
    await withLoading(async () => {
      chatBody.classList.toggle("hidden", true);

      const commands = [
        "You greet me.",
        "You tell me about something.",
        "I ask you a question about yourself. You answer.",
        "You tell me a story.",
        "You tell me about your recent activites.",
        "You tell me directly about yourself.",
        "You tell me directly about your past.",
        "You tell me directly about your status.",
        "You tell me directly about your wish.",
        "I say something. You react to it.",
        "You tell me a secret.",
        "You tell me about places.",
      ];

      const command = getRandomItem(commands) + " without actions.";

      const makeUp = getRandomItem(["You make up things.", ""]);
      const relate = getRandomItem(["Not based on recent conversation.", ""]);

      const message = [makeUp, relate, command].join(" ");

      addMessage("user", message, true);

      const botReply = await getBotReply();
      if (!botReply) {
        currentMessages.pop();
        return;
      }

      currentMessages.pop();
      toggleDialogueBox(botReply);
      dialogueBody.classList.toggle("hidden", false);
    });
  }

  function goOn() {
    sendMessage(goOnMsg);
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
    notify("Text copied successfully!");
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

  debugActions.push(() => {
    console.log("currentMessages", currentMessages);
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
