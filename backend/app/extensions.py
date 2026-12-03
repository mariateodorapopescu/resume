from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

# Limiter-ul numără cererile per adresă IP
limiter = Limiter(key_func=get_remote_address, default_limits=["300 per minute"])
