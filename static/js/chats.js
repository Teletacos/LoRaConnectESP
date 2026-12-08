function filterChats() {
    const q = document.querySelector(".search-box").value.toLowerCase().trim();
    document.querySelectorAll("#chat-list .chat").forEach(row => {
        const name = row.querySelector(".chat-name").textContent.toLowerCase();
        const id = row.querySelector(".chat-id").textContent.toLowerCase();
        const lastMsg = (row.querySelector(".chat-msg")?.textContent || "").toLowerCase();
        row.style.display = (name.includes(q) || id.includes(q) || lastMsg.includes(q)) ? "" : "none";
    });
}

async function loadChatsPage() {
    const res = await fetch("/api/chats");
    if (!res.ok) return;

    let data = await res.json();
    document.getElementById("identity-box").innerHTML = `
        <img class="identity-picture" src="/static/images/user-pics/${data.identity.picture_name ?? ""}">
        <div class="identity-info">
            <p class="identity-name">${data.identity.name ?? ""}</p>
            <p class="identity-id">${data.identity.id ?? ""}</p>
        </div>
    `;

    document.getElementById("chat-list").innerHTML = data.chats.map(chat => `
        <li class="chat" id="chat-${chat.id ?? ""}" data-members="${(chat.member_ids || []).join(",")}">
            <a class="chat-link" href="/chat/${chat.id ?? ""}">
                <img class="chat-picture" src="/static/images/icons/group.svg">
                <div class="chat-content">
                    <div class="chat-content-top">
                        <p class="chat-name">${chat.name ?? ""}</p>
                        <p class="chat-id">${chat.id ?? ""}</p>
                    </div>
                    <div class="chat-content-bottom">
                        <p class="chat-msg">${chat.last_message ?? ""}</p>
                        <div class="chat-members">
                            ${(chat.member_picture_names || []).map(pic => `<img class="chat-member-picture" src="/static/images/user-pics/${pic ?? ""}">`).join("")}
                        </div>
                    </div>
                </div>
            </a>
            <button type="button" class="chat-edit-button animated" data-id="${chat.id ?? ""}">
                <img class="icon" src="/static/images/icons/edit.svg">
            </button>
        </li>
    `).join("");

    document.getElementById("contact-list").innerHTML = data.contacts.map(c => `
        <div class="contact" id="contact-${c.id ?? ""}">
            <div class="contact-left">
                <img class="contact-picture" src="/static/images/user-pics/${c.picture_name ?? ""}">
                <div class="contact-content">
                    <div>
                        <p class="contact-name">${c.name ?? ""}</p>
                        <p class="contact-id">${c.id ?? ""}</p>
                    </div>
                </div>
            </div>
            <input class="contact-checkbox" type="checkbox" name="member-${c.id ?? ""}">
        </div>
    `).join("");

    filterChats();
}

document.querySelector(".search-box").addEventListener("input", filterChats);

loadChatsPage();