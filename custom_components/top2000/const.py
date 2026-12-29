DOMAIN = "top2000"
# Known internal hostnames for the canonical repository and common URL variants.
DEFAULT_URL = "http://9ab1dc9c-top2000:5060"
DISCOVERY_URLS = (
    DEFAULT_URL,
    "http://e991784f-top2000:5060",
    "http://12cd960a-top2000:5060",
    "http://localhost:5060",
    "http://homeassistant:5060",
)

CONF_SHOW_CONTROL_CENTER = "show_control_center"

CONF_ALLOW_NON_ADMIN = "allow_non_admin"

CONF_FESTIVE_THEME = "festive_theme"
CONF_FESTIVE_ANIMATIONS = "festive_animations"
CONF_FESTIVE_PREVIEW = "festive_preview"

STABLE_URLS = DISCOVERY_URLS[:3]
BETA_URLS = (
    "http://5fe9d2dd-top2000-beta:5060",
    "http://0c0ee718-top2000-beta:5060",
    "http://bc139a2f-top2000-beta:5060",
    "http://80e4453e-top2000-beta:5060",
    "http://ab2b25ce-top2000-beta:5060",
)

CONF_CUSTOM_SIDEBAR_ICON = "custom_sidebar_icon"
