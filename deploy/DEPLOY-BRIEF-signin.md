You're helping deploy an update to the 365 SMG Client Portal. The portal runs on Proxmox VM 150 (10.50.0.10, user smgadmin), which is reachable over SSH from this Mac. It's served at https://portal.365securitymg.com through a Cloudflare Tunnel. Only touch VM 150: no changes to VM 151 (God's Eye), Cloudflare, pfSense or the switch.

Jorge must OK this before any step that changes the server. Show him the plan first and wait for his yes. Read-only checks are fine before that. Never ask for, print or copy secrets (SMG_SECRET_KEY, MS_CLIENT_SECRET, sign-in codes, tokens). If one is needed, Jorge types it directly on the VM.

## What's being deployed

Branch `claude/dreamy-franklin-rmnvi0` of Sentry2464/365smg-website, code at commit `c6df4d8`. Later commits on the branch, such as the one adding this brief, only change docs. The live portal is release `20261015-024412-89a6866`. Two changes since then:

1. **Sign-in options (cb88638):**
   - Clients get a 6-digit code by email instead of an authenticator app.
   - "Remember this device" lasts 30 days for clients and 7 for staff.
   - Passkeys (Face ID / fingerprint).
   - A new Sign-in & security page.
   - Staff keep the authenticator app. Existing app users stay on it.
   - A database migration runs automatically at startup.
2. **Security upgrades (c6df4d8):** Next.js 16.2.6 → 16.4.6 (critical advisories) and nodemailer → 10.6.0. npm audit shows 0 vulnerabilities.

## Steps

**1. Read-only checks** (on VM 150, via `ssh smgadmin@10.50.0.10`):
- `node --version`: must be v20 or newer; 22.x expected.
- `readlink /opt/smg-portal/current`: should show the 89a6866 release.
- `systemctl is-active smg-portal`
- `df -h /opt /var/lib/smg`: the build needs about 2 GB free.

**2. Email test.** Clients' sign-in codes go out by email, so email must work. Run `sudo smg-admin send-test-email --to <a 365securitymg.com mailbox Jorge picks>` and have Jorge confirm it arrived. If it fails, stop and report; don't deploy.

**3. Stop and get Jorge's OK** to deploy.

**4. Back up the database:**
```bash
sudo systemctl start smg-db-backup.service && ls -lt /var/lib/smg/backups | head -3
```
If that unit isn't present, run instead:
```bash
sudo -u smg sqlite3 /var/lib/smg/portal.db ".backup /var/lib/smg/portal-pre-signin.db"
```

**5. Deploy:**
```bash
sudo BRANCH=claude/dreamy-franklin-rmnvi0 smg-deploy
```
This builds a new release (`npm ci` plus `next build`), switches over, health-checks, and rolls back by itself if the check fails. It takes a few minutes. The release name ends in the branch head's short commit: `c6df4d8` or a later docs-only commit.

**6. Checks after the deploy:**
- `readlink /opt/smg-portal/current`: ends in the branch head's short commit (see step 5).
- `systemctl is-active smg-portal`: active.
- `journalctl -u smg-portal -n 40 --no-pager`: no errors (especially migration errors).
- `curl -s http://127.0.0.1:3000/portal/login | grep -o "Face ID or fingerprint"`: should print the phrase.
- `sudo -u smg sqlite3 /var/lib/smg/portal.db "select mfa_method, count(*) from users group by 1"`: existing authenticator-app users show as `totp`.
- `curl -sI https://portal.365securitymg.com/portal/login | head -1`: 200.

**7. Report:**
- the email test result;
- the release name;
- the output of each check;
- anything unexpected.

Then ask Jorge to try signing in on a phone and a laptop, and to add a passkey from "Sign-in & security" in the avatar menu.

## If something goes wrong

- **Undo the deploy:** `sudo smg-deploy --rollback` returns to the previous release. The new database tables stay but the old code ignores them.
- **Passkeys only:** add `SMG_PASSKEYS=0` to `/etc/smg-portal.env`, then `sudo systemctl restart smg-portal`. No rollback needed.
- **Remember periods:** set `SMG_TRUST_DAYS_CLIENT` and `SMG_TRUST_DAYS_STAFF` in the same file.
