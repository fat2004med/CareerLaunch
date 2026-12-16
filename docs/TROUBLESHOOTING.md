# Troubleshooting (Windows)

| Problem | Fix |
|---|---|
| `FATAL: JWT_SECRET must be set` | Create `server\.env` from `.env.example` and set a 32+ character `JWT_SECRET`. |
| `Failed to start server … Is MongoDB running?` | `Get-Service MongoDB`, then `Start-Service MongoDB` (run PowerShell as Administrator). Check `MONGODB_URI`. Use `127.0.0.1` instead of `localhost` if IPv6 causes issues. |
| `npm` is not recognised | Reinstall Node.js with "Add to PATH", then open a new terminal. |
| Port 5000 or 5173 already in use | Change `PORT` in `server\.env`, or stop the other process: `netstat -ano | findstr :5000` then `taskkill /PID <pid> /F`. If you change the API port, start Vite with `$env:VITE_API_PROXY="http://localhost:5001"; npm run dev`. |
| PowerShell blocks `npm` scripts (execution policy) | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| Frontend shows "Network Error" | The backend is not running, or the Vite proxy target is wrong. Start `server` first. |
| CORS error in production | Set `CLIENT_URL` in `server\.env` to the exact origin you open in the browser (comma-separate several). |
| Tests hang on "Downloading MongoDB" | The first run downloads `mongod`. If your network blocks it, the tests fall back to the built-in test server automatically after a timeout, or set `TEST_MONGODB_URI` to your local MongoDB. |
| "Too many attempts" when logging in | Auth endpoints allow 20 attempts per 15 minutes per IP. Wait or restart the server in development. |
| Uploaded CV shows very little text | Scanned/image-only PDFs have no text layer. Export a text-based PDF or DOCX. |
| Voice dictation button missing | Your browser lacks the Web Speech API — use Chrome or Edge. |
| Browser notifications do not appear | Enable them in Settings and allow notifications for the site in your browser. |
| Forgot password email never arrives | Email delivery is not configured. In development use the link shown on screen. |
| Monaco editor does not load | A plain code box is used as a fallback. Run `npm install` again in `client`. |
| Want a fresh database | `mongosh careerlaunch --eval "db.dropDatabase()"` then `npm run seed`. |
