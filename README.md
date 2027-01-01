# Mission 2027

**[Open the live dashboard](https://2027tracker.vercel.app/)** · [Mobile preview](docs/mobile.png)

Mission 2027 brings daily habits, study milestones, projects and journal reflections into one personal dashboard. Its activity calendar shows what you completed each day, from a single practice session to a full week of study.

![Example 2027 calendar with daily activity, streaks and a selected day's tasks](docs/activity.png)

*The preview uses sample activity. Your own calendar starts with the dated records saved in your browser.*

## Try it in 30 seconds

1. Open **Overview** and check **DSA practice** under **Today’s checklist**.
2. Today’s square turns green. Check another task to see the shade change.
3. Select any square to see that day’s completed items. On a phone, swipe the calendar horizontally.
4. From any section, select **Today** at the top to return to the calendar.

## How progress works

| Activity | How it counts |
| --- | --- |
| Daily habits | Each checked habit counts once per local day. The checklist starts fresh at midnight. |
| Study and career checklists | Completing a topic, project or roadmap milestone records the date. Unchecking it removes its contribution. |
| Journal | A saved, nonempty reflection counts once. Editing it keeps the same count. |
| Streaks | Consecutive active days build a streak. Yesterday’s streak stays current while you still have today to continue it. |

The calendar has four green levels for one, two, three, and four or more completions. Select a year to review its active days, total completions and best streak. The current streak can cross a year boundary.

## Your data

Progress stays in local browser storage. No account, GitHub token or LeetCode connection is required. There is no automatic sync between devices.

Use **Settings → Export backup** before clearing browser data or changing devices. Importing a backup replaces current progress. Keep backups private because they contain journal entries and historical activity.

Older backups retain their checklist status. The calendar can show past habits and journal entries with dates. Previously completed tasks without dates stay checked and do not add invented activity to the calendar.

## Development

The dashboard uses HTML, CSS and JavaScript. Vercel serves the repository root as a static website without a build step.

```bash
git clone https://github.com/Vikasmv2007/2027_Tracker.git
cd 2027_Tracker
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). The calendar logic lives in [activity.js](activity.js) and its responsive styles in [activity.css](activity.css).

### Browser tests

With Python Playwright installed and Chromium available at `/usr/bin/chromium`, run the tests against the running site.

```bash
python3 tests/calendar.py http://localhost:8000
```

The suite uses isolated desktop and mobile browser sessions to check daily completion, undo, date selection, streaks, journal entries and persistence across reloads.
