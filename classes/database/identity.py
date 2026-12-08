class Identity:
    def __init__(self, identity_dict):
        self.id = identity_dict.get("id") or 0
        self.name = identity_dict.get("name") or ""
        self.picture_name = identity_dict.get("picture_name") or ""
        self.password = identity_dict.get("password") or ""

    def to_html_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "picture_name": self.picture_name
        }

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "picture_name": self.picture_name,
            "password": self.password,
        }