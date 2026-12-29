# CampusConnect testing checklist

Record the date, browser, result, and evidence for each test. Mark a test PASS only after performing it.

| ID | Test | Expected result | Result |
|---|---|---|---|
| T01 | Open the home page | Page loads without console/server errors | Not yet tested |
| T02 | Browse events | Events are displayed | Not yet tested |
| T03 | Search by event title | Matching event is displayed | Not yet tested |
| T04 | Filter by category | Only selected category is displayed | Not yet tested |
| T05 | Open Admin while signed out | Login form is shown | Not yet tested |
| T06 | Sign in with correct credentials | Admin management view appears | Not yet tested |
| T07 | Sign in with wrong password repeatedly | Login rate limit eventually applies | Not yet tested |
| T08 | Add event with valid fields | Event is stored and appears publicly | Not yet tested |
| T09 | Submit incomplete event | Server rejects invalid input | Not yet tested |
| T10 | Delete event as admin | Event is removed | Not yet tested |
| T11 | Add announcement | Announcement is stored and displayed | Not yet tested |
| T12 | Delete announcement as admin | Announcement is removed | Not yet tested |
| T13 | Refresh browser/restart server | Database records remain | Not yet tested |
| T14 | Log out, then try admin API | Protected operation is rejected | Not yet tested |
| T15 | Test narrow/mobile viewport | Layout remains usable without horizontal overflow | Not yet tested |
| T16 | Keyboard navigation and labels | Controls can be reached and understood | Not yet tested |

## Evidence to collect
- Screenshots of home page, event search/filter, login, admin actions and mobile layout.
- Terminal output showing server startup.
- Browser developer console and network panel checks.
- Deployment URL and repository URL once published.
