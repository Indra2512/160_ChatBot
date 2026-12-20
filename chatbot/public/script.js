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

