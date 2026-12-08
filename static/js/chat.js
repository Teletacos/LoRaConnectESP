const chatId = window.location.pathname.split("/").filter(Boolean).pop();
const messageContainer = document.getElementById("messages");
const sendForm = document.getElementById("send-form");
const messageInput = document.getElementById("message-input");

async function loadChatPage(forceScroll = false) {
    if (document.hidden && !forceScroll) return;

    const atBottom =
        messageContainer.scrollHeight -
        messageContainer.scrollTop -
        messageContainer.clientHeight < 100;

    const res = await fetch(`/api/chat/${encodeURIComponent(chatId)}`);
    if (!res.ok) return;

    let data = await res.json();

    document.getElementById("chat-name").textContent = data.chat.name;
    messageInput.placeholder = `Message ${data.chat.name}`;

    messageContainer.innerHTML = data.chat.messages.map(m => `
        <p class="message ${m.is_sender ? "receiver-message" : "sender-message"}">
            <img src="/static/images/user-pics/${m.picture_name ?? ""}" class="message-icon">
            ${m.content ?? ""}
            ${m.status ?? ""}
        </p>
    `).join("");

    if (forceScroll || atBottom) {
        messageContainer.scrollTop = messageContainer.scrollHeight;
    }
}

sendForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text) return;

    messageInput.value = "";
    const body = new URLSearchParams({ message: text }).toString();

    await fetch(`/chat/${encodeURIComponent(chatId)}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
    });

    await loadChatPage(true);
});

loadChatPage(true);
setInterval(loadChatPage, 3000);