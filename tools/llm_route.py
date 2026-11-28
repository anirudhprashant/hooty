"""Hooty's view of the shared text-LLM route (Open Design primary, OpenCode Go fallback).

Every writer in `tools/` does `import llm_route` — `llm.py`, `m27.py`, `vlm.py` — but the module itself
had never been committed, so on 29 Nov 2026 every one of them died at import with
`ModuleNotFoundError: No module named 'llm_route'` and no tool in the repo could write a sentence.
The route is shared with the other agents on this box and lives at `~/scripts/llm_route.py`; keeping a
copy here would drift away from it and putting the keys in the repo is worse, so this file loads the
shared module by path and re-exports what the writers use.

Nothing here decides a route or holds a key: the shared module reads keys from the environment and the
Hermes env files. If it is ever missing, the import error says so plainly instead of pretending.
"""
import importlib.util
import os

SHARED = os.environ.get('HOOTY_LLM_ROUTE', os.path.expanduser('~/scripts/llm_route.py'))

if not os.path.exists(SHARED):
    raise ImportError(f'the shared LLM route is missing at {SHARED}; tools/llm.py cannot write anything')

_spec = importlib.util.spec_from_file_location('_shared_llm_route', SHARED)
_route = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_route)

MODEL = _route.MODEL
ROUTES = _route.ROUTES
RouteError = _route.RouteError
available = _route.available
chat = _route.chat
key_for = _route.key_for
post = _route.post
