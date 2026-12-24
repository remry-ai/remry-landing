"""The starting notebook for the demo: a team before Claude has been told anything this session."""
import json, sys
sys.path.insert(0, sys.path[0])
from remry import call
ids = {}

def person(name, title, lead=None):
    p = call("person.create", name=name, extensions={"org": {"title": title}})
    ids[name] = p["id"]
    if lead: call("personRelation.add", fromId=ids[lead], toId=p["id"], kind="LEAD_OF")
    return p["id"]
def group(kind, name, members=()):
    g = call("group.create", kind=kind, name=name); ids[name] = g["id"]
    for m in members: call("group.addMember", groupId=g["id"], personId=ids[m])
person("Alice Johnson", "Head of Growth")
person("Marcus Lee", "Sales Manager", "Alice Johnson")
person("Priya Shah", "Marketing Manager", "Alice Johnson")
person("Tom Reid", "Content Lead", "Priya Shah")
person("Ria Malik", "Account Executive", "Marcus Lee")
person("Sam Okoro", "Account Executive", "Marcus Lee")
call("person.setMe", id=ids["Alice Johnson"])
group("DEPARTMENT", "Growth", ["Alice Johnson", "Marcus Lee", "Priya Shah", "Tom Reid", "Ria Malik", "Sam Okoro"])
group("TEAM", "Marketing", ["Priya Shah", "Tom Reid"])
group("TEAM", "Sales", ["Marcus Lee", "Ria Malik", "Sam Okoro"])
def project(name, status, team, start, end, parent=None, est=None):
    kw = dict(name=name, status=status, ownerType="GROUP", ownerId=ids[team],
              startDate=start + "T00:00:00.000Z", endDate=end + "T00:00:00.000Z")
    if parent: kw["parentId"] = ids[parent]
    if est: kw.update(daysOptimistic=est[0], daysLikely=est[1], daysPessimistic=est[2])
    ids[name] = call("project.create", **kw)["id"]
project("Spring launch", "in-progress", "Marketing", "2026-08-01", "2026-12-15", est=(40, 60, 90))
project("Launch event", "committed", "Marketing", "2026-10-01", "2026-11-15", "Spring launch", (5, 8, 12))
project("Customer survey", "done", "Marketing", "2026-08-01", "2026-09-10", "Spring launch", (8, 10, 15))
project("Brand guidelines", "in-progress", "Marketing", "2026-09-15", "2026-11-30", est=(15, 20, 30))
project("Website redesign", "in-progress", "Marketing", "2026-09-01", "2027-03-01", est=(30, 45, 70))
project("Partner program", "proposed", "Sales", "2026-11-01", "2027-01-31", est=(10, 15, 25))
project("New checkout", "in-progress", "Sales", "2026-08-15", "2026-12-01", est=(25, 35, 50))
project("Trade show booth", "abandoned", "Sales", "2026-07-01", "2026-09-01", est=(10, 20, 30))
project("Annual pricing", "committed", "Sales", "2026-10-15", "2027-02-15", est=(20, 30, 45))
call("relation.add", fromType="PROJECT", fromId=ids["Website redesign"], toType="PROJECT", toId=ids["Brand guidelines"], kind="DEPENDS_ON")
up = call("goal.create", title="Double inbound leads", ownerType="GROUP", ownerId=ids["Marketing"], period="2026-H2", unit="leads", baseline=400, target=800, status="ON_TRACK")
ids["Double inbound leads"] = up["id"]
nl = call("goal.create", title="Grow the newsletter to 20,000", ownerType="GROUP", ownerId=ids["Marketing"], parentId=up["id"],
          period="2026-H2", unit="subscribers", baseline=8000, target=20000, status="ON_TRACK")
ids["Grow the newsletter to 20,000"] = nl["id"]
call("goal.checkIn", goalId=nl["id"], date="2026-07-15T00:00:00.000Z", value=8000, status="ON_TRACK", comment="Starting point.")
call("goal.checkIn", goalId=nl["id"], date="2026-08-15T00:00:00.000Z", value=11200, status="ON_TRACK", comment="The summer giveaway landed well.")
call("relation.add", fromType="PROJECT", fromId=ids["Customer survey"], toType="GOAL", toId=nl["id"], kind="RELATED")
call("todo.create", title="Book the launch venue", priority=3, entityType="PROJECT", entityId=ids["Spring launch"])
call("todo.create", title="Draft the sales commission plan", priority=1, entityType="GROUP", entityId=ids["Growth"])
call("note.add", entityType="PROJECT", entityId=ids["Spring launch"], content="Launch date agreed for the second week of March.")
ids["Expense policy"] = call("page.create", title="Expense policy", content="- **Owner:** Alice Johnson\n- **Reviewed:** 2026-09\n\nTravel and equipment over $500 need approval from your manager first.")["id"]
json.dump(ids, open(sys.path[0] + "/ids.json", "w"), indent=1)
print("seeded", len(ids))
