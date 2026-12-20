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

function consumeSseChunk(buffer, onToken) {
    const lines = buffer.split("\n");
    const remainder = lines.pop() ?? "";

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) {
            continue;
        }

        const payload = trimmed.slice(5).trim();
        if (!payload || payload === "[DONE]") {
            continue;
        }

        try {
            const token = JSON.parse(payload);
            if (typeof token === "string") {
                onToken(token);
            } else if (token && typeof token.token === "string") {
                onToken(token.token);
            }
        } catch (err) {
            console.error("Gagal membaca token SSE:", err, payload);
        }
    }

    return remainder;
}

chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const text = userInput.value.trim();
    if (!text) {
        return;
    }

    if (activeController) {
        activeController.abort();
    }
    activeController = new AbortController();

    addMessage(text, "user");
    messages.push({ role: "user", content: text });

    userInput.value = "";
    setFormBusy(true);

    const botBubble = addMessage("Sedang mengetik...", "bot", { streaming: true });
    let botResponse = "";
    let streamCompleted = false;

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages }),
            signal: activeController.signal,
        });

        if (!response.ok) {
            const errMsg = await parseErrorMessage(response);
            throw new Error(errMsg);
        }

        if (!response.body) {
            throw new Error("Streaming response tidak didukung browser/server.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                buffer += decoder.decode();
                break;
            }
            buffer += decoder.decode(value, { stream: true });
            buffer = consumeSseChunk(buffer, (token) => {
                botResponse += token;
                botBubble.content.textContent = botResponse;
                scrollToBottom();
            });
        }

        if (buffer.trim()) {
            consumeSseChunk(`${buffer}\n`, (token) => {
                botResponse += token;
                botBubble.content.textContent = botResponse;
                scrollToBottom();
            });
        }

        streamCompleted = true;

        if (botResponse) {
            messages.push({ role: "assistant", content: botResponse });
        } else {
            botBubble.content.textContent = "(Tidak ada respons dari model)";
        }
    } catch (error) {
        if (error.name === "AbortError") {
            botBubble.message.remove();
            messages.pop();
            return;
        }
        console.error(error);
        botBubble.content.textContent = `Maaf, terjadi kesalahan: ${error.message}`;
        messages.pop();
    } finally {
        botBubble.message.classList.remove("is-streaming");
        if (!streamCompleted) {
            setFormBusy(false);
            userInput.focus();
        } else {
            setFormBusy(false);
            userInput.focus();
        }
        activeController = null;
    }
});