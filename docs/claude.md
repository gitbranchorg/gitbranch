# Gitbank x Claude Desktop

Connect Claude Desktop to your Gitbank vault in 6 steps.

## 1. Install Claude Desktop

https://claude.ai/download -> choose Mac or Windows -> install as usual.

## 2. Open the config file

**Mac** -- open Terminal and paste:

```bash
mkdir -p ~/Library/Application\ Support/Claude && open -e ~/Library/Application\ Support/Claude/claude_desktop_config.json
```

**Windows** -- open Notepad, File -> Open:

```
C:\Users\<your_username>\AppData\Roaming\Claude\claude_desktop_config.json
```

If the file does not exist yet, create a new file with that name.

## 3. Paste the config and save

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

Save -> close the editor.

## 4. Restart Claude Desktop

Quit fully (not just minimize) -> reopen -> wait for it to finish loading.

## 5. Verify the connection

At the bottom of the chat box you will see a hammer icon (🔨). Click it -> **gitbank** should appear with 4 tools listed.

If it does not appear: quit and reopen Claude Desktop again.

## 6. Test it

Type in Claude chat:

```
Use gitbank to get vault balance for github user imrenone
```

Expected result:

```
WETH  -> 0.000666
USDC  -> 504.70
vault -> 0x93A3...899D
```
