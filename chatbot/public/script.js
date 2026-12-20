const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const submitButton = chatForm.querySelector("button");

const messages = [];
let activeController = null;

function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
}

