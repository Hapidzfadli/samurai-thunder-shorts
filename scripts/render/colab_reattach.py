"""Pasang kembali sesi Colab yang 'pruned' dari daftar assignment server."""
import sys
from colab_cli.common import state
from colab_cli.auth import AuthProvider
from colab_cli.state import SessionState
import os
state.auth_provider = AuthProvider(os.environ.get("COLAB_AUTH", "oauth2"))  # sama dengan default `colab --auth`
name = sys.argv[1]
asg = state.client.list_assignments()
print("assignments:", [a.endpoint for a in asg])
if not asg:
    sys.exit(1)
a = asg[0]
info = a.runtime_proxy_info
s = SessionState(name=name, token=info.token, url=info.url, endpoint=a.endpoint, token_expires_at=info.expires_at(), variant="GPU", accelerator="T4")
state.store.add(s)
print("tersambung kembali:", name)
