function filterContacts() {
    const q = document.querySelector(".search-box").value.toLowerCase().trim();
    document.querySelectorAll("#contact-list .contact").forEach(row => {
        const name = row.querySelector(".contact-name").textContent.toLowerCase();
        const id = row.querySelector(".contact-id").textContent.toLowerCase();
        row.style.display = (name.includes(q) || id.includes(q)) ? "" : "none";
    });
}

async function loadContactsPage() {
    const res = await fetch("/api/contacts");
    if (!res.ok) return;

    let data = await res.json();
    if (typeof data === "string") {
        data = JSON.parse(data);
    }

    document.getElementById("identity-box").innerHTML = `
        <img class="identity-picture" src="/static/images/user-pics/${data.identity.picture_name ?? ""}">
        <div class="identity-info">
            <p class="identity-name">${data.identity.name ?? ""}</p>
            <p class="identity-id">${data.identity.id ?? ""}</p>
        </div>
    `;

    document.getElementById("contact-list").innerHTML = data.contacts.map(c => `
        <div class="contact" id="contact-${c.id ?? ""}">
            <img class="contact-picture" src="/static/images/user-pics/${c.picture_name ?? ""}">
            <div class="contact-content">
                <div>
                    <p class="contact-name">${c.name ?? ""}</p>
                    <p class="contact-id">${c.id ?? ""}</p>
                </div>
                <div>
                    <button type="button" class="contact-edit-button animated" data-id="${c.id ?? ""}">
                        <img class="icon" src="/static/images/icons/edit.svg">
                    </button>
                </div>
            </div>
        </div>
    `).join("");

    filterContacts();
}

document.querySelector(".search-box").addEventListener("input", filterContacts);

loadContactsPage();