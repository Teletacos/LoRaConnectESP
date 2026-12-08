import gc
import json
import time
import _thread
import asyncio
import classes.database.data_handler as data_handler
from classes.lora_sender import LoraSender
from classes.database.message import Message
from classes.database.contact import Contact
from classes.database.chat import Chat

import lib.microweb.wifi as wifi
from lib.microweb.microweb import MicroWeb, Response

MESSAGE_COOLDOWN = 1000
last_message_time = 0

identity = data_handler.get_identity()
lora_sender = LoraSender(identity.id)

app = MicroWeb(debug=True, ap={"ssid": identity.name, "password": identity.password})

app.add_static("/static/manifest.json", "static/manifest.json")
app.add_static("/static/css/general.css", "static/css/general.css")
app.add_static("/static/css/chats.css", "static/css/chats.css")
app.add_static("/static/css/chat.css", "static/css/chat.css")
app.add_static("/static/css/contacts.css", "static/css/contacts.css")
app.add_static("/static/css/footer.css", "static/css/footer.css")
app.add_static("/static/css/search.css", "static/css/search.css")

app.add_static("/static/js/chat.js", "static/js/chat.js")
app.add_static("/static/js/chats.js", "static/js/chats.js")
app.add_static("/static/js/contacts.js", "static/js/contacts.js")
app.add_static("/static/js/chats_popup.js", "static/js/chats_popup.js")
app.add_static("/static/js/contact_popup.js", "static/js/contact_popup.js")

app.add_static("/static/images/icons/chats.svg", "static/images/icons/chats.svg")
app.add_static("/static/images/icons/edit.svg", "static/images/icons/edit.svg")
app.add_static("/static/images/icons/add.svg", "static/images/icons/add.svg")
app.add_static("/static/images/icons/search.svg", "static/images/icons/search.svg")
app.add_static("/static/images/icons/arrow-back.svg", "static/images/icons/arrow-back.svg")
app.add_static("/static/images/icons/arrow-up.svg", "static/images/icons/arrow-up.svg")
app.add_static("/static/images/icons/group.svg", "static/images/icons/group.svg")
app.add_static("/static/images/icons/close.svg", "static/images/icons/close.svg")
app.add_static("/static/images/user-pics/kristina.png", "static/images/user-pics/kristina.png")
app.add_static("/static/images/user-pics/walter.png", "static/images/user-pics/walter.png")
app.add_static("/static/images/user-pics/default.png", "static/images/user-pics/default.png")


# HELPERS
def url_decode(value):
    if not value:
        return ""
    result = bytearray()
    i = 0

    while i < len(value):
        if value[i] == '+':
            result.append(32)
            i += 1
        elif value[i] == '%' and i + 2 < len(value):
            try:
                result.append(int(value[i + 1:i + 3], 16))
                i += 3
            except ValueError:
                result.extend(value[i].encode())
                i += 1
        else:
            result.extend(value[i].encode("utf-8"))
            i += 1

    return result.decode("utf-8")

def safe_int(value):
    try:
        return int(value)
    except Exception as e:
        return 0

# HTML
@app.route('/', methods=["GET"])
@app.route('/chats', methods=["GET"])
def chats_page(request):
    return app.render_template("templates/chats.html")

@app.route('/contacts', methods=["GET"])
def contacts_page(request):
    return app.render_template("templates/contacts.html")

@app.route("/chat/<chat_id>", methods=["GET"])
def chat_page(request, match):
    return app.render_template("templates/chat.html")


# API
@app.route('/api/chats', methods=["GET"])
def api_chats(request):
    gc.collect()
    contacts = data_handler.get_all_contacts()
    chats = data_handler.get_all_chats()

    payload = {
        "identity": identity.to_html_dict(),
        "chats": [
            chat.to_html_dict(identity, contacts)
            for chat in chats
        ],
        "contacts": [
            contact.to_html_dict()
            for contact in contacts
        ]
    }
    return app.json_response(payload)

@app.route('/api/contacts', methods=["GET"])
def api_contacts(request):
    gc.collect()
    contacts = data_handler.get_all_contacts()
    payload = {
        "identity": identity.to_html_dict(),
        "contacts": [
            contact.to_html_dict()
            for contact in contacts
        ]
    }
    return app.json_response(payload)

@app.route("/api/chat/<chat_id>", methods=["GET"])
def api_chat(request, match):
    gc.collect()
    chat_id = safe_int(match.group(1))
    chat = data_handler.get_chat(chat_id)
    contacts = data_handler.get_all_contacts()
    payload = {
        "chat": chat.to_html_dict(identity, contacts)
    }
    return app.json_response(payload)


# POST
@app.route("/chats/add", methods=["POST"])
def add_chat(request):
    form = request.form or {}
    member_ids = []
    for key in form:
        if "member-" in key:
            _, member_id = key.split("-")
            member_ids.append(safe_int(member_id))

    raw_id = form.get("id", "")
    chat_id = safe_int(raw_id) if raw_id else None
    chat_name = url_decode(form.get("name", ""))

    if data_handler.get_chat(chat_id):
        return Response('{"ok": false, "reason": "chat not found"}', status=429, headers={"Content-Type": "application/json"})

    new_chat = Chat(id=chat_id, name=chat_name, member_ids=member_ids)

    data_handler.save_chat(new_chat)
    return Response('{"ok": true}', headers={"Content-Type": "application/json"})

@app.route("/chats/edit/<chat_id>", methods=["POST"])
def edit_chat(request, match):
    form = request.form or {}
    old_chat_id = safe_int(match.group(1))

    member_ids = []
    for key in form:
        if "member-" in key:
            _, member_id = key.split("-")
            member_ids.append(safe_int(member_id))

    raw_id = form.get("id", "")
    new_id = safe_int(raw_id) if raw_id else old_chat_id
    new_name = url_decode(form.get("name", ""))

    data_handler.update_chat(old_chat_id, Chat(id=new_id, name=new_name, member_ids=member_ids))
    return Response('{"ok": true}', headers={"Content-Type": "application/json"})

@app.route("/chats/delete/<chat_id>", methods=["POST"])
def delete_chat(request, match):
    chat_id = safe_int(match.group(1))
    data_handler.delete_chat(chat_id)
    return Response('{"ok": true}', headers={"Content-Type": "application/json"})

@app.route("/chat/<chat_id>/send", methods=["POST"])
def send_chat_message(request, match):
    global last_message_time
    chat_id = safe_int(match.group(1))

    if time.ticks_diff(time.ticks_ms(), last_message_time) < MESSAGE_COOLDOWN:
        return Response('{"ok": false, "reason": "cooldown"}', status=429, headers={"Content-Type": "application/json"})

    chat = data_handler.get_chat(chat_id)
    form_message = request.form.get("message", "")
    message_to_send = url_decode(form_message)

    if 0 < len(message_to_send) < 100:
        message = Message(
            id=len(chat.messages),
            sender_id=identity.id,
            content=message_to_send,
            status=Message.PENDING
        )
        recv_id = [x for x in chat.member_ids if x != identity.id][0] if len(chat.member_ids) > 0 else None
        if not recv_id:
            return Response('{"ok": false, "reason": "no receiver to send"}', status=429, headers={"Content-Type": "application/json"}) 
        ack = lora_sender.queue_message(message, chat_id, recv_id)
        if ack:
            last_message_time = time.ticks_ms()
        return Response('{"ok": true}', headers={"Content-Type": "application/json"})
    return Response('{"ok": false}', status=400, headers={"Content-Type": "application/json"})

@app.route("/contacts/add", methods=["POST"])
def add_contact(request):
    form = request.form or {}
    raw_id = form.get("id", "")
    contact_id = safe_int(raw_id) if raw_id else None
    contact_name = url_decode(form.get("name", ""))

    new_contact = Contact(id=contact_id, name=contact_name)
    data_handler.add_contact(new_contact)
    return Response('{"ok": true}', headers={"Content-Type": "application/json"})

@app.route("/contacts/edit/<contact_id>", methods=["POST"])
def edit_contact(request, match):
    form = request.form or {}
    contact_id = safe_int(match.group(1))
    new_id = safe_int(form.get("id"))
    new_name = url_decode(form.get("name", ""))

    new_contact = Contact(id=new_id, name=new_name)
    data_handler.update_contact(contact_id, new_contact)
    return Response('{"ok": true}', headers={"Content-Type": "application/json"})

@app.route("/contacts/delete/<contact_id>", methods=["POST"])
def delete_contact(request, match):
    contact_id = safe_int(match.group(1))
    data_handler.delete_contact(contact_id)
    return Response('{"ok": true}', headers={"Content-Type": "application/json"})


# MAIN
async def main():
    #_thread.start_new_thread(app.run, ())
    await app.run()
    #await lora_sender.start_queue()

asyncio.run(main())