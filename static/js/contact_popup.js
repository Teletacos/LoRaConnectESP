const popupWrapper = document.querySelector(".popup-wrapper");
const popupClose = document.querySelector(".popup-close");
const popupForm = document.querySelector(".popup-content");
const popupName = document.querySelector(".popup-name");
const popupId = document.querySelector(".popup-id");
const popupSubmitBtn = document.querySelector(".popup-submit-button");
const popupDeleteBtn = document.querySelector(".popup-delete-button");
const addBtn = document.querySelector(".header-add-button");
const contactList = document.getElementById("contact-list");

let editingContactId = null;

// Open popup in "Add contact" mode
addBtn.addEventListener("click", () => {
    editingContactId = null;
    popupForm.reset();
    popupForm.action = "/contacts/add";
    popupSubmitBtn.textContent = "Add";
    popupDeleteBtn.style.display = "none";
    popupWrapper.style.display = "flex";
});

// Open popup in "Edit contact" mode
contactList.addEventListener("click", (e) => {
    const editBtn = e.target.closest(".contact-edit-button");
    if (!editBtn) return;

    const id = editBtn.dataset.id;
    editingContactId = id;
    const row = document.getElementById("contact-" + id);
    popupName.value = row.querySelector(".contact-name").textContent.trim();
    popupId.value = id;

    popupForm.action = "/contacts/edit/" + id;
    popupSubmitBtn.textContent = "Apply";
    popupDeleteBtn.style.display = "";
    popupWrapper.style.display = "flex";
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
            if (typeof loadContactsPage === "function") {
                await loadContactsPage();
            }
        }
    } finally {
        popupSubmitBtn.disabled = false;
    }
});

// Delete contact via fetch()
popupDeleteBtn.addEventListener("click", async () => {
    if (!editingContactId) return;
    popupDeleteBtn.disabled = true;

    try {
        const res = await fetch(`/contacts/delete/${encodeURIComponent(editingContactId)}`, {
            method: "POST"
        });

        if (res.ok) {
            popupWrapper.style.display = "none";
            popupForm.reset();
            if (typeof loadContactsPage === "function") {
                await loadContactsPage();
            }
        }
    } finally {
        popupDeleteBtn.disabled = false;
    }
});