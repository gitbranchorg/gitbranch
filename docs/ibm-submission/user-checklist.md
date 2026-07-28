# IBM AI Builders Challenge — User Action Checklist

Yang harus dikerjain manual (tidak bisa dikerjain oleh bot/script):

## 1. Daftar IBM SkillsBuild
- URL: https://skillsbuild.org
- Buat akun IBM SkillsBuild (atau login kalau sudah ada)
- Selesaikan minimal 1 badge yang relevan (contoh: "AI Fundamentals" atau watsonx badge)
- Challenge biasanya require bukti SkillsBuild completion di submission form

## 2. Register di BeMyApp
- URL: https://ibm-ai-builders.bemyapp.com (atau link resmi dari IBM)
- Daftar sebagai participant
- Isi project form pakai isi dari `docs/ibm-submission/submission-form.md`
- Upload atau paste link video di field yang tersedia

## 3. Bikin video demo
- Pakai script kasar dari diskusi kita sebagai panduan
- Durasi: maks 3 menit
- Yang perlu direkam:
  - GitHub Issue dengan bot comment
  - IBM Bob (watsonx agent) terhubung ke gitbank.io/api/mcp
  - Bob menjawab: vault balance, transactions, project status
- Upload ke YouTube sebagai unlisted
- Paste URL ke submission form

## 4. Connect IBM Bob ke MCP server
Config yang perlu ditambahkan ke watsonx agent tool:
```json
{
  "mcpServers": {
    "gitbank": {
      "type": "http",
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
```
- Test dengan prompt: "What is the vault balance for github user teamgitbank?"

## 5. Buat repo gitbankio/mcp di GitHub (jika belum ada)
- Buka: https://github.com/organizations/gitbankio/repositories/new
- Nama repo: `mcp`
- Visibility: Public
- Jangan init dengan README (push script yang handle)
- Setelah repo dibuat, jalankan: `node scripts/push-repos.mjs mcp`

## 6. Submit sebelum deadline
- Deadline: 31 Juli 2026
- Pastikan semua field di BeMyApp terisi: video URL, GitHub link, deployed URL
- Double check: https://gitbank.io dan https://gitbank.io/api/mcp harus live saat review

## Status saat ini
- [x] MCP server live di /api/mcp (4 tools)
- [x] Smart contract verified di Base Mainnet
- [x] GitHub bot aktif
- [x] Submission form sudah disiapkan
- [ ] SkillsBuild badge
- [ ] BeMyApp registration
- [ ] Video demo
- [ ] IBM Bob connected dan tested
- [ ] Repo gitbankio/mcp dibuat dan di-push
