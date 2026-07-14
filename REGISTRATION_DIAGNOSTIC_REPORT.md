# REGISTRATION_DIAGNOSTIC_REPORT

## Diagnosis Summary
The registration process is throwing a visible stack trace on the backend terminal when a user attempts to register. Although the backend actually succeeds in creating the account, this causes confusion, and repeated attempts result in frontend errors.

## Technical Details

- **Exact file where failure occurs:** 
  `passlib/handlers/bcrypt.py` (inside the Python environment site-packages)
  
- **Exact function name:** 
  `_load_backend_mixin`
  
- **Exact exception message:** 
  `AttributeError: module 'bcrypt' has no attribute '__about__'`
  
- **Exact HTTP status code:** 
  `201 Created` (on the first attempt) / `409 Conflict` (on subsequent attempts)
  
- **Exact root cause:** 
  The project is using `passlib` for password hashing alongside a newer version of the `bcrypt` library (`>= 4.0.0`). The newer `bcrypt` library removed the `__about__` module, which `passlib` attempts to read during initialization. 
  
  **Why the frontend fails:**
  When `passlib` encounters this missing attribute, it logs a massive `(trapped) error reading bcrypt version` stack trace to the backend terminal. However, `passlib` *recovers* from this and successfully hashes the password, saving the user to the database (`civic_eye.db`) and returning a `201 Created`. 
  
  Because the user sees the error in the terminal, they often assume it failed and click "Create account" again. On the second click, the backend correctly identifies that the email is already in the database and returns a `409 Conflict` (Email already registered). If CORS network blockages occur (due to the current `allow_origins=["*"]` + `allow_credentials=True` configuration in `main.py`), the browser intercepts the 409 response, stripping the detailed error message, which causes the frontend Axios catch block to fall back to the generic `"Failed to create account"` message.
