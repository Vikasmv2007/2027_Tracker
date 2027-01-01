# Mission 2027

[Open the DSA dashboard](https://2027tracker.vercel.app/#dsa)

## Connect LeetHub

1. In Settings, export a backup of your current browser progress.
2. On GitHub, [create a fine-grained personal access token](https://github.com/settings/personal-access-tokens/new) with an expiry, access to **Vikasmv2007/LeetCode only** and **Contents → Read-only**. Leave all other optional permissions off.
3. On the production tracker, open **DSA tracker → Connect private repository**. Paste the token there and select **Connect & sync**. Never put a token in a chat, issue, backup or commit.
4. Continue solving with LeetHub enabled. The tracker checks on page load, every 15 minutes while visible and when returning after 15 minutes. Sync now requests an immediate refresh.

The Vercel function reads stats.json, topic headings from README.md and commit dates for changed problem directories. It never fetches solution files. The token travels over HTTPS and is stored in an encrypted, secure HttpOnly cookie that lasts up to 90 days. Reconnect after expiry. Disconnect clears the cookie. Revoke the token on GitHub to invalidate it everywhere.

## Counting practice

- The first recorded solve counts once. Additional LeetHub submissions on the same local day count once per problem. Later practice days count as revisions. LeetHub must update the solution in stats.json and produce a matching submission commit.
- First solves in 2027 advance the annual target. Earlier activity contributes to all-time totals, topic counts and streaks. Existing manual records remain in browser storage. Matches use problem ID or normalized title.
- Weekly reports start Monday. The current streak includes yesterday until today ends. Reminders are due 1, 3, 7 and 14 days after the first solve. Solving again clears earlier reminders.
- Activity is saved locally on this device. Use a trusted browser. Exported JSON contains personal progress and notes in plain text. Settings → Import backup replaces progress. The DSA snapshot importer merges history instead.

## Deployment

Deploy the repository root as a static site with a Node.js Vercel function. Configure LEET_SESSION_KEY as a sensitive 32-byte random value encoded in hexadecimal. The sync endpoint only accepts the production origin. Rotating the key requires users to reconnect. Never include private data or credentials in this repository.

Run `TZ=UTC node tests/check.cjs` to check the merge, streaks, reminders, API access and session handling with synthetic examples.
