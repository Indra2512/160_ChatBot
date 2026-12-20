const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const submitButton = chatForm.querySelector("button");

const messages = [];
let activeController = null;

function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
}

function addMessage(text, sender, { streaming = false } = {}) {
    const message = document.createElement("div");
    message.classList.add("message", sender);
    if (streaming) {
        message.classList.add("is-streaming");
    }

    const content = document.createElement("div");
    content.classList.add("message-content");
    content.textContent = text;

    message.appendChild(content);
    chatBox.appendChild(message);
    scrollToBottom();

    return { message, content };
}

function setFormBusy(busy) {
    userInput.disabled = busy;
    submitButton.disabled = busy;
    submitButton.textContent = busy ? "Menunggu..." : "Kirim";
}

async function parseErrorMessage(response) {
    const rawText = await response.text();
    if (!rawText) {
        return `HTTP ${response.status}`;
    }
    try {
        const parsed = JSON.parse(rawText);
        return parsed.error || parsed.message || `HTTP ${response.status}`;
    } catch {
        return rawText.slice(0, 180);
    }
}

