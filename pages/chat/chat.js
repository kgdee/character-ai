const ChatPage = (() => {
  const chatBody = document.querySelector(".chat-body");
  const messagesDisplay = document.querySelector(".messages-display");
  const systemNotice = document.querySelector(".system-notice");
  const typingIndicator = document.querySelector(".typing-indicator");
  const messageInput = document.querySelector(".message-input textarea");
  const audioPlayer = document.getElementById("audioPlayer");
  const goOnBtn = document.querySelector(".go-on-btn");

  const goOnMsg = "*You act*";
  const maxMessages = 100;
  let systemPrompt = "";

  let currentUserName = getUserName();
  let currentMessages = [];
  let currentCharacter = null;

  async function init() {
    applyCharacter(CHARACTERS[0]);
    // initChat();
  }

  function getGeminiApiUrl() {
    return `https://generativelanguage.googleapis.com/v1beta/models/${currentSettings.model}:generateContent?key=${CONFIG.GEMINI_API_KEY}`;
  }

  function initChat() {
    currentMessages = load(`currentMessages_${currentCharacter?.name}`, []);
    messagesDisplay.innerHTML = "";

    if (currentCharacter && currentMessages.length <= 0) {
      // Add the information and greeting message to the history
      addMessage(
        "user",
        `(OOC: Your role: "${currentCharacter.intro}. ${currentCharacter.background}". Scenario: "You meet me (a male stranger)")`,
        false,
      );
      addMessage("model", currentCharacter.greeting);
    }

    MenuModal.close();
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

    if (shouldDisplay) appendMessage(msgData);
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
        "This action cannot be undone.",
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
      "This action cannot be undone.",
    );
    if (!confirmed) return;

    const isDeleted = await deleteMessage(messageId);
    if (isDeleted) getBotReply();
  }

  async function restartChat() {
    const confirmed = await ConfirmModal.confirmAction(
      `Restart this chat?`,
      "This will clear your conversation and start a new session.",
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
        item.parts[0].text === goOnMsg ? "" : createMessageHTML(item),
      )
      .join("");
    scrollChat();
  }

  function updateUI() {
    renderMessages();

    systemNotice.classList.toggle(
      "hidden",
      currentCharacter || currentMessages.length > 0,
    );

    document.body.style.background = currentCharacter?.image
      ? `url("${currentCharacter.image}") top center / cover no-repeat fixed`
      : "";

    document.title = `${currentCharacter?.name ? `${currentCharacter.name} - ` : ""}Character Chat`;
    Navbar.changeTitle(currentCharacter?.name);
  }

  function applyCharacter(character) {
    currentCharacter = formatCharacter(character);

    systemPrompt = `This is a roleplay chat. Constraints: Keep answers brief (under 3 sentences). Narration example: *Example*. Message example: Example`;

    initChat();
  }

  function scrollChat(isSmooth = false) {
    chatBody.scrollTo({
      top: chatBody.scrollHeight,
      behavior: isSmooth ? "smooth" : "auto",
    });
  }

  function appendMessage(data) {
    systemNotice.classList.add("hidden");

    messagesDisplay.insertAdjacentHTML("beforeend", createMessageHTML(data));

    if (data.role !== "user") listenMessage(data.id);
    scrollChat(true);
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
      <button onclick="ChatPage.listenMessage('${data.id}')"><i class="bi bi-volume-up"></i></button>
      <button onclick="ChatPage.copyMessage('${data.id}')"><i class="bi bi-copy"></i></button>
      ${!isUser ? `<button onclick="ChatPage.redoMessage('${data.id}')"><i class="bi bi-arrow-clockwise"></i></button>` : ""}
      ${isUser ? `<button onclick="ChatPage.deleteMessage('${data.id}', true)"><i class="bi bi-trash"></i></button>` : ""}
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

  async function getBotReply(userPrompt) {
    try {
      loading(true);

      toggleTypingIndicator(true);

      if (userPrompt) addMessage("user", userPrompt, userPrompt !== goOnMsg);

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
            `API Request failed with status ${response.status}`,
        );
      }

      const data = await response.json();
      const botReply = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!botReply) {
        throw new Error("Invalid response format received from the API.");
      }

      addMessage("model", botReply);
      saveMessages();

      toggleTypingIndicator(false);

      loading(false);

      return botReply;
    } catch (error) {
      handleError(error);
    }
  }

  function sendMessage(text) {
    if (isLoading) return;

    text = text || messageInput.value.trim();

    if (!text) return;

    messageInput.value = "";

    getBotReply(text);
  }

  function goOn() {
    sendMessage(goOnMsg);
  }

  function listenMessage(messageId) {
    const message = currentMessages.filter((item) => item.id === messageId)[0];
    if (!message) return;

    const text = removeEmphasized(message.parts[0].text);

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

  function formatCharacter(character) {
    // Deep clone to avoid mutating the original object
    const formattedChar = JSON.parse(JSON.stringify(character));
    const characterName = formattedChar.name;

    // Helper function to replace placeables in strings
    const replacePlaceholders = (str) => {
      if (typeof str !== "string") return str;
      return str
        .replaceAll("{char}", characterName)
        .replaceAll("{user}", currentUserName);
    };

    // Iterate over all keys in the object
    for (const key in formattedChar) {
      if (typeof formattedChar[key] === "string") {
        formattedChar[key] = replacePlaceholders(formattedChar[key]);
      }
    }

    return formattedChar;
  }

  function toggleChatBody() {
    messagesDisplay.classList.toggle("invisible");
  }

  async function changeUserName() {
    const newUserName = prompt("Enter your new user name:", currentUserName);

    if (newUserName && newUserName.trim() !== "") {
      currentUserName = newUserName;
      save("currentUserName", currentUserName);
    }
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
    listenMessage,
    copyMessage,
    redoMessage,
    deleteMessage,
    toggleChatBody,
  };
})();

currentPage = ChatPage;
