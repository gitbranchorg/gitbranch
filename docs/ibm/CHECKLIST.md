# IBM AI Builders Challenge — User Action Checklist
# Things only you can do (not automatable by the agent)

---

## BEFORE SUBMISSION

### 1. IBM SkillsBuild badge (required)
- [ ] Go to: https://skillsbuild.org/college-students
- [ ] Complete the IBM AI course (any from the required list)
- [ ] Download or screenshot your badge/certificate
- [ ] Keep it ready — BeMyApp requires proof of completion

### 2. Register on BeMyApp
- [ ] Go to: https://ibmaichallenge.bemyapp.com
- [ ] Create an account (or log in if already registered)
- [ ] Start a new project submission

### 3. Record the demo video (3 min)
- [ ] Open IBM watsonx.ai Agent Lab — add Gitbank MCP:
  - URL: https://gitbank.io/api/mcp
  - Transport: Streamable HTTP
- [ ] Test these 3 prompts live on camera:
  1. "What is the vault balance for github user teamgitbank?"
  2. "Show me the last 5 transactions for teamgitbank."
  3. "What is the status of the v2-launch project?"
- [ ] Record the full session (follow VIDEO_SCRIPT.md)
- [ ] Upload to YouTube (unlisted) or Loom
- [ ] Copy the video URL

### 4. Fill in the BeMyApp form
- [ ] Use BEMYAPP_SUBMISSION.md for all copy-paste content
- [ ] Paste in the video URL from step 3
- [ ] Select track: Wildcard — Future of Work
- [ ] Upload SkillsBuild badge/certificate
- [ ] Add team member(s) if any

### 5. Push gitbankio/mcp to GitHub
- [ ] Confirm to the agent: "yes, push mcp"
- [ ] Verify repo appears at: https://github.com/gitbankio/mcp
- [ ] Check README renders correctly on GitHub

### 6. Submit on BeMyApp
- [ ] Review all fields
- [ ] Submit before July 31, 2026 23:59 AoE

---

## AFTER SUBMISSION

- [ ] Screenshot the submission confirmation page
- [ ] Note your submission ID / project URL on BeMyApp
- [ ] Share the GitHub repo link in any relevant IBM channels
- [ ] Monitor email for IBM AI Builders updates

---

## QUICK REFERENCE

| Item | URL |
|------|-----|
| BeMyApp submission | https://ibmaichallenge.bemyapp.com |
| IBM SkillsBuild | https://skillsbuild.org/college-students |
| MCP endpoint | https://gitbank.io/api/mcp |
| MCP page | https://gitbank.io/mcp |
| GitHub repo | https://github.com/gitbankio/mcp |
| Deadline | July 31, 2026 |

---

## WHAT THE AGENT ALREADY BUILT

- [x] lib/mcp package with 4 tools (get_vault_balance, get_transactions, get_project_status, list_repos)
- [x] /api/mcp route mounted in api-server (Streamable HTTP, MCP 1.0)
- [x] Standalone /mcp page on gitbank.io
- [x] push-repos.mjs configured for gitbankio/mcp
- [x] README.md (IBM Bob focused) in push-repos.mjs
- [x] Video script (docs/ibm/VIDEO_SCRIPT.md)
- [x] BeMyApp submission copy (docs/ibm/BEMYAPP_SUBMISSION.md)

**Remaining for you:** SkillsBuild badge, video recording, BeMyApp form, "yes push mcp" confirmation
