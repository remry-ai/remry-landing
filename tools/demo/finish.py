"""What your agent files in each of the demo's examples, applied to the seeded notebook (seed.py)."""
import json, os, sys
from datetime import datetime, timedelta, timezone
sys.path.insert(0, sys.path[0])
from remry import call
HERE = sys.path[0]
ids = json.load(open(os.path.join(HERE, "ids.json")))
days = lambda n: (datetime.now(timezone.utc) + timedelta(days=n)).strftime("%Y-%m-%dT00:00:00.000Z")

# 1. An org change.
dana = call("person.create", name="Dana Park", extensions={"org": {"title": "Events Manager"}})["id"]
ids["Dana Park"] = dana
call("personRelation.add", fromId=ids["Priya Shah"], toId=dana, kind="LEAD_OF")
call("group.addMember", groupId=ids["Marketing"], personId=dana)
call("group.addMember", groupId=ids["Growth"], personId=dana)

# 2. After a 1:1.
call("note.add", entityType="PERSON", entityId=dana,
     content="Wants to lead the customer research for the spring launch. Said the sign-up survey is the part she’d change first.")
call("todo.create", title="Book 1:1 with Dana", priority=2, entityType="PERSON", entityId=dana, targetDate=days(7))

# 3. A blocked project.
wr = ids["Website redesign"]
call("project.update", id=wr, status="blocked")
call("note.add", entityType="PROJECT", entityId=wr, content="Blocked until the new brand guidelines are signed off.")
call("todo.create", title="Chase Tom on the brand guidelines", priority=1, entityType="PROJECT", entityId=wr)

# 4. A goal check-in.
call("goal.checkIn", goalId=ids["Grow the newsletter to 20,000"], date="2026-09-10T00:00:00.000Z", value=14200,
     status="ON_TRACK", comment="The webinar brought in another 1,800.")

# 5. A wiki page.
hs = call("page.create", title="HubSpot", content="- **Vendor:** HubSpot\n- **Cost:** $24,000 a year, 10 seats\n"
          "- **Renews:** March 2027\n\nEmail, the newsletter and lead tracking. Marketing owns the account.")["id"]
ids["HubSpot"] = hs
call("relation.add", fromType="GROUP", fromId=ids["Marketing"], toType="PAGE", toId=hs, note="Runs the newsletter on it")

# 6. Writing up the quarter.
doc = call("doc.add", entityType="GROUP", entityId=ids["Marketing"], title="Q3 review")["id"]
ids["Q3 review"] = doc
md = open(os.path.join(HERE, "q3.md")).read().replace("{{launch}}", f"/app/projects/{ids['Spring launch']}") \
    .replace("{{hubspot}}", f"/app/wiki/{hs}")
call("doc.update", id=doc, content=md)


# 7. A sync doc: one brief from three sources, with where they disagree.
checkout = ids["New checkout"]
# The prompt goes on the project, which makes its sync doc ("New checkout brief"); the links are its sources.
call("sync.setPrompt", entityType="PROJECT", entityId=checkout,
     prompt="PRD: scope and launch plan. Linear: status, dates and open issues. Pricing sheet: the tiers only. "
            "Flag any disagreement on dates or scope.")
links = []
for url, title in [("https://www.notion.so/acme/New-checkout-PRD-6f1c2a9e4b7d4e0f9a3b5c8d7e6f1a2b", "Notion: New checkout PRD"),
                   ("https://linear.app/acme/project/new-checkout-3f9a1c2e", "Linear: New checkout"),
                   ("https://docs.google.com/spreadsheets/d/1aB2cD3eF4gH5iJ6kL7mN8oP9qR0sT/edit", "Sheets: Checkout pricing")]:
    links.append(call("link.add", entityType="PROJECT", entityId=checkout, url=url, title=title, syncSource=True)["id"])
call("sync.save", entityType="PROJECT", entityId=checkout, content=open(os.path.join(HERE, "brief.md")).read(),
     syncedLinkIds=links)
ids["New checkout brief"] = next(d["id"] for d in call("doc.list", entityType="PROJECT", entityId=checkout) if d.get("isSync"))

# 8. A spreadsheet page: the team's software, with formulas.
money = {"type": "currency", "symbol": "$", "decimals": 0}
sheet = {"columns": [{"title": "Tool"}, {"title": "Owner"}, {"title": "Seats"},
                     {"title": "Annual cost", "format": money}, {"title": "Per seat", "format": money}, {"title": "Renews"}],
         "data": [["HubSpot", "Marketing", "10", "24000", "=D1/C1", "Mar 2027"],
                  ["Salesforce", "Sales", "12", "21600", "=D2/C2", "Jan 2027"],
                  ["Canva", "Marketing", "8", "1200", "=D3/C3", "Aug 2027"],
                  ["Zoom", "Growth", "20", "3600", "=D4/C4", "Jun 2027"],
                  ["Slack", "Growth", "20", "2100", "=D5/C5", "Nov 2027"],
                  ["Total", "", "=SUM(C1:C5)", "=SUM(D1:D5)", "=D6/C6", ""]]}
ids["Software"] = call("page.create", title="Software", bodyType="sheet", content=json.dumps(sheet))["id"]

# 9. A drawing: the customer journey, as your agent writes it (a skeleton the app lays out).
blue, green, grey = "#a5d8ff", "#b2f2bb", "#e9ecef"
# Placed in a compact grid (x, y) rather than one long row, so it reads on a phone too.
box = lambda i, t, c, x, y: {"type": "rectangle", "id": i, "label": {"text": t}, "x": x, "y": y,
                             "backgroundColor": c, "fillStyle": "solid"}
drawing = {"skeleton": [
    box("ads", "Ads and social", grey, 0, 0), box("news", "Newsletter", grey, 230, 0),
    box("web", "Webinar", grey, 460, 0),
    box("site", "Website", blue, 230, 140),
    box("signup", "Free trial", blue, 0, 290), box("call", "Sales call", blue, 230, 290),
    box("demo", "Product demo", blue, 460, 290),
    {"type": "ellipse", "id": "cust", "label": {"text": "Customer"}, "x": 240, "y": 430,
     "backgroundColor": green, "fillStyle": "solid"},
    {"type": "arrow", "start": {"id": "ads"}, "end": {"id": "site"}},
    {"type": "arrow", "start": {"id": "news"}, "end": {"id": "site"}},
    {"type": "arrow", "start": {"id": "web"}, "end": {"id": "site"}},
    {"type": "arrow", "start": {"id": "site"}, "end": {"id": "signup"}, "label": {"text": "try"}},
    {"type": "arrow", "start": {"id": "site"}, "end": {"id": "call"}, "label": {"text": "talk"}},
    {"type": "arrow", "start": {"id": "site"}, "end": {"id": "demo"}},
    {"type": "arrow", "start": {"id": "signup"}, "end": {"id": "cust"}},
    {"type": "arrow", "start": {"id": "call"}, "end": {"id": "cust"}},
    {"type": "arrow", "start": {"id": "demo"}, "end": {"id": "cust"}}]}
ids["Customer journey"] = call("page.create", title="Customer journey", bodyType="drawing",
                               content=json.dumps(drawing))["id"]

json.dump(ids, open(os.path.join(HERE, "ids.json"), "w"), indent=1)
print("finished", len(ids))
