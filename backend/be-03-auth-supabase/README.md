# Auth — Login & protect (FlyRank Backend AI Engineering, BE-03)

A FastAPI service that signs users up and logs them in through **Supabase Auth**, then guards private routes with the **JWT** Supabase issues. Public routes stay open. Protected routes need `Authorization: Bearer <access_token>`, and Supabase verifies the token on every request.

```
client ──email+password──▶ POST /auth/login ──▶ Supabase Auth ──▶ access_token (JWT)
client ──Bearer <JWT>────▶ GET /protected/... ──▶ current_user dependency ──▶ supabase.auth.get_user(token)
                                                        └─ invalid / expired / logged out ──▶ 401
```

## Set up `.env`

```bash
cd backend/be-03-auth-supabase
cp .env.example .env
```

| Variable | Where to get it |
| --- | --- |
| `SUPABASE_URL` | Hosted project: Supabase Dashboard → Project Settings → API → Project URL. Local: `supabase start` prints the API URL (`http://127.0.0.1:54321`). |
| `SUPABASE_KEY` | The **anon / publishable** key from the same place. Never the service-role key. |
| `PORT` | Optional, default 8000. |

`.env` is in `.gitignore`, so keys never reach GitHub. Only `.env.example` is committed.

If you use a hosted project, either turn off **Confirm email** (Authentication → Sign In / Providers → Email) or click the confirmation link before logging in. Local Supabase has confirmation off by default.

## Run it (one command)

```bash
python -m venv .venv && .venv\Scripts\activate   # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

The log shows `Server running and connected to Supabase`. Swagger UI is at <http://127.0.0.1:8000/docs>.

## API reference

| Method | Path | Auth? | Success | Errors |
| --- | --- | --- | --- | --- |
| POST | `/auth/signup` | no | **201** `{"user": {...}}` | 400 missing email/password, or Supabase refused it (weak password, already registered) |
| POST | `/auth/login` | no | **200** `access_token`, `refresh_token`, `expires_in`, `user` | 400 missing fields, 401 `{"error": "Invalid login credentials"}` |
| POST | `/auth/logout` | **Bearer** | **204** (Supabase session revoked) | 401 |
| GET | `/public/info` | no | **200** `{"message": "Welcome stranger! This info is public."}` | |
| GET | `/protected/profile` | **Bearer** | **200** `id`, `email`, `created_at`, `last_sign_in_at` | 401 `Access token required` / `Invalid or expired token` |
| GET | `/protected/dashboard` | **Bearer** | **200** welcome message | 401 |

How a request is guarded (`main.py`):

1. `bearer_scheme = HTTPBearer(auto_error=False)` reads the `Authorization` header and also tells Swagger these routes are locked.
2. `bearer_token`: no header, a non-Bearer scheme, or an empty token returns **401 `Access token required`**.
3. `current_user` is the reusable guard (a FastAPI dependency). It calls `supabase.auth.get_user(token)`. A tampered, expired or logged-out token returns **401 `Invalid or expired token`**.
4. A protected route only adds `me: CurrentUser = Depends(current_user)`. Its own code runs only after the token is verified.

A fresh Supabase client is created for each request, so one user's session can never leak into another request on the same server.

## Swagger UI

Protected routes show a padlock. Click **Authorize**, paste the `access_token` from `/auth/login`, then use **Try it out** on `/protected/profile`. `persistAuthorization` keeps the token after a page reload.

![Swagger UI with locked routes](docs/swagger.png)

![Authorize dialog for the bearer token](docs/swagger-authorize.png)

## Proof it works against real Supabase

[`e2e.sh`](e2e.sh) runs every curl checkpoint from the assignment against a running server (`bash e2e.sh`):

```
PASS  signup (new user) -> 201
PASS  signup without password -> 400
PASS  login with wrong password -> 401
PASS  login -> 200
PASS  public info, no token -> 200
PASS  profile, no token -> 401
PASS  profile, valid token -> 200
PASS  profile, tampered token -> 401
PASS  dashboard, valid token -> 200
PASS  dashboard, tampered token -> 401
PASS  logout -> 204
PASS  profile after logout -> 401
```

The workflow [`.github/workflows/backend-be03-auth.yml`](../../.github/workflows/backend-be03-auth.yml) runs it on GitHub Actions against a real Supabase Auth server. The runner starts that server with `supabase start`, so no keys are stored anywhere. Passing run: [backend-be03-auth #1](https://github.com/RamzanPUCIT/flyrank-ml-internship/actions/runs/46811639617). The same job also runs the 9 unit tests in [`test_api.py`](test_api.py), which use a fake Supabase so they run offline:

```bash
pytest -q
```

## Requirements checklist

- [x] Server starts with one documented command (`uvicorn main:app --reload`)
- [x] `.env` used for the Supabase URL and key, and `.gitignore` keeps it off GitHub
- [x] `POST /auth/signup` and `POST /auth/login` talk to Supabase Auth
- [x] `GET /protected/profile` extracts and verifies the Bearer token
- [x] Status codes: 201 signup, 200 login/read, 204 logout, 400 missing input, 401 missing, invalid or expired token
- [x] Auth check is one reusable dependency (`current_user`), used by profile, dashboard and logout
- [x] Swagger UI at `/docs` with a working Bearer **Authorize** button
- [x] Stage-by-stage commits (Stage 0 → Stage 6) and this README


