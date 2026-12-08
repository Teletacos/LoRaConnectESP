const popupWrapper = document.querySelector(".popup-wrapper");
const popupClose = document.querySelector(".popup-close");
const popupForm = document.querySelector(".popup-content");
const popupName = document.querySelector(".popup-name");
const popupId = document.querySelector(".popup-id");
const popupContactList = document.querySelector(".popup .contact-list");
const popupSubmitBtn = document.querySelector(".popup-submit-button");
const popupDeleteBtn = document.querySelector(".popup-delete-button");
const addBtn = document.querySelector(".header-add-button");
const chatList = document.getElementById("chat-list");

let editingChatId = null;

// Open popup in "Add chat" mode
addBtn.addEventListener("click", () => {
    editingChatId = null;
    popupForm.reset();
    popupForm.action = "/chats/add";
    popupContactList.style.display = "";
    popupSubmitBtn.textContent = "Add chat";
    popupDeleteBtn.style.display = "none";
    popupWrapper.style.display = "flex";
});

// Open popup in "Edit chat" mode
chatList.addEventListener("click", (e) => {
    const editBtn = e.target.closest(".chat-edit-button");
    if (!editBtn) return;

    e.preventDefault();
    e.stopPropagation();

    const id = editBtn.dataset.id;
    editingChatId = id;
    const row = document.getElementById("chat-" + id);
    popupName.value = row.querySelector(".chat-name").textContent.trim();
    popupId.value = id;

    const currentMembers = new Set((row.dataset.members || "").split(",").filter(Boolean));
    popupContactList.querySelectorAll(".contact-checkbox").forEach(cb => {
        const memberId = cb.name.replace("member-", "");
        cb.checked = currentMembers.has(memberId);
    });

    popupForm.action = "/chats/edit/" + id;
    popupContactList.style.display = "";
    popupSubmitBtn.textContent = "Apply";
    popupDeleteBtn.style.display = "";
    popupWrapper.style.display = "flex";
});

// Toggle checkbox when clicking anywhere on a contact row inside the popup
popupContactList.addEventListener("click", (e) => {
    if (e.target.classList.contains("contact-checkbox")) return;
    const contactRow = e.target.closest(".contact");
    if (!contactRow) return;

    const checkbox = contactRow.querySelector(".contact-checkbox");
    if (checkbox) checkbox.checked = !checkbox.checked;
});

// Close popup
popupClose.addEventListener("click", () => {
    popupWrapper.style.display = "none";
});

popupWrapper.addEventListener("click", (e) => {
    if (e.target === popupWrapper) {
        popupWrapper.style.display = "none";
    }
});

// Submit Add / Edit via fetch()
popupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    popupSubmitBtn.disabled = true;

    try {
        const body = new URLSearchParams(new FormData(popupForm)).toString();
        const res = await fetch(popupForm.action, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body
        });

        if (res.ok) {
            popupWrapper.style.display = "none";
            popupForm.reset();
            await loadChatsPage();
        }
    } finally {
        popupSubmitBtn.disabled = false;
    }
});

// Delete chat via fetch()
popupDeleteBtn.addEventListener("click", async () => {
    if (!editingChatId) return;
    popupDeleteBtn.disabled = true;

    try {
        const res = await fetch(`/chats/delete/${encodeURIComponent(editingChatId)}`, {
            method: "POST"
        });

        if (res.ok) {
            popupWrapper.style.display = "none";
            popupForm.reset();
            if (typeof loadChatsPage === "function") {
                await loadChatsPage();
            }
        }
    } finally {
        popupDeleteBtn.disabled = false;
    }
});